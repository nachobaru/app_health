package com.nachobaru.grizz.wear

import android.content.Context
import android.content.SharedPreferences
import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.ceil

enum class Screen { HOME, TABATA, SET, REST, EXLIST, SUMMARY, SENT }

enum class Kind(val label: String) { PREP("Prepárate"), WORK("¡Dale!"), REST("Descansa"), SETREST("Pausa larga") }

data class Phase(val kind: Kind, val secs: Int, val round: Int, val set: Int)

/** Un TABATA en marcha. Las mismas fases que el temporizador de la app del móvil. */
class TabataRun(val p: Preset) {
    val phases: List<Phase> = buildList {
        if (p.prep > 0) add(Phase(Kind.PREP, p.prep, 0, 1))
        for (s in 1..p.sets) {
            for (r in 1..p.rounds) {
                add(Phase(Kind.WORK, p.work, r, s))
                if (r < p.rounds && p.rest > 0) add(Phase(Kind.REST, p.rest, r, s))
            }
            if (s < p.sets && p.setRest > 0) add(Phase(Kind.SETREST, p.setRest, 0, s))
        }
    }
    val total = phases.sumOf { it.secs }
    var i by mutableIntStateOf(0)
    var left by mutableFloatStateOf(phases[0].secs.toFloat())
    var running by mutableStateOf(true)
    var finished by mutableStateOf(false)
    val phase get() = phases[i.coerceAtMost(phases.size - 1)]
    val remaining get() = (phases.drop(i + 1).sumOf { it.secs } + left).toInt().coerceAtLeast(0)
}

/** Estado de la app del reloj (un único objeto para todo el proceso). */
object Grizz {
    private lateinit var prefs: SharedPreferences
    lateinit var haptics: Haptics
    lateinit var sync: Sync
    private val scope = MainScope()
    private var inited = false

    var data by mutableStateOf(SyncData(DEFAULT_PRESETS, emptyList(), 0))
    var screen by mutableStateOf(Screen.HOME)
    var live by mutableStateOf<Live?>(null)
    var tabata by mutableStateOf<TabataRun?>(null)
    var restLeft by mutableFloatStateOf(0f)
    var sentOk by mutableStateOf(true)

    private var tabataJob: Job? = null
    private var restJob: Job? = null

    fun init(ctx: Context) {
        if (inited) return
        inited = true
        prefs = ctx.getSharedPreferences("grizz", Context.MODE_PRIVATE)
        haptics = Haptics(ctx)
        prefs.getString("data", null)?.let { j -> parseSync(j, prefs.getLong("dataAt", 0))?.let { data = it.withDefaults() } }
        live = parseLive(prefs.getString("live", null))
        sync = Sync(ctx) { raw -> onPhoneData(raw) }
        live?.let { if (it.restEnd > System.currentTimeMillis()) { screen = Screen.REST; runRest() } }
    }

    private fun SyncData.withDefaults() = if (presets.isEmpty()) copy(presets = DEFAULT_PRESETS) else this

    /** Llega del móvil (al abrir la app o cuando cambian las rutinas en el móvil). */
    private fun onPhoneData(raw: String) {
        if (raw == prefs.getString("raw", null)) return   // lo mismo de siempre: no pisar cambios locales
        val now = System.currentTimeMillis()
        val d = parseSync(raw, now) ?: return
        data = d.withDefaults()
        prefs.edit().putString("raw", raw).putString("data", raw).putLong("dataAt", now).apply()
    }

    private fun saveData() {
        val o = JSONObject().apply {
            put("presets", JSONArray().apply {
                data.presets.forEach { p ->
                    put(JSONObject().apply {
                        put("id", p.id); put("name", p.name); put("prep", p.prep); put("work", p.work); put("rest", p.rest)
                        put("rounds", p.rounds); put("sets", p.sets); put("setRest", p.setRest)
                    })
                }
            })
            put("routines", JSONArray().apply {
                data.routines.forEach { r ->
                    put(JSONObject().apply {
                        put("id", r.id); put("name", r.name)
                        put("ex", JSONArray().apply { r.ex.forEach { put(it.toJson()) } })
                    })
                }
            })
        }
        prefs.edit().putString("data", o.toString()).putLong("dataAt", data.at).apply()
    }

    private fun saveLive() {
        prefs.edit().apply { live?.let { putString("live", it.toJson()) } ?: remove("live") }.apply()
    }

    val keepScreenOn get() = screen == Screen.TABATA || screen == Screen.SET || screen == Screen.REST

    // ---------------- TABATA ----------------

    fun startTabata(p: Preset) {
        stopTabata()
        val t = TabataRun(p)
        tabata = t
        screen = Screen.TABATA
        if (t.phase.kind == Kind.WORK) haptics.work() else haptics.click()
        tabataJob = scope.launch {
            var last = SystemClock.elapsedRealtime()
            var lastTick = -1
            while (isActive && !t.finished) {
                delay(100)
                val now = SystemClock.elapsedRealtime()
                val dt = (now - last) / 1000f
                last = now
                if (!t.running) continue
                t.left -= dt
                val sec = ceil(t.left).toInt()
                if (sec in 1..3 && sec != lastTick) { lastTick = sec; haptics.tick() }
                while (t.left <= 0f) {
                    lastTick = -1
                    if (t.i + 1 >= t.phases.size) { t.left = 0f; t.finished = true; haptics.done(); break }
                    t.i += 1
                    t.left += t.phases[t.i].secs
                    if (t.phase.kind == Kind.WORK) haptics.work() else haptics.rest()
                }
            }
        }
    }

    fun toggleTabata() { tabata?.let { if (!it.finished) { it.running = !it.running; haptics.click() } } }

    fun stopTabata() {
        tabataJob?.cancel(); tabataJob = null
        tabata = null
        if (screen == Screen.TABATA) screen = Screen.HOME
    }

    // ---------------- Musculación ----------------

    fun startGym(r: Routine) {
        val cur = live
        if (cur != null && (cur.r == r.id || cur.doneSets > 0)) { screen = if (cur.restEnd > System.currentTimeMillis()) Screen.REST else Screen.SET; return }
        live = Live(
            id = "w" + System.currentTimeMillis().toString(36), r = r.id, name = r.name, start = System.currentTimeMillis(),
            ex = r.ex.map { e -> e.copy(sets = e.sets.map { it.copy(done = false) }) },
        )
        saveLive()
        haptics.click()
        screen = Screen.SET
    }

    fun resume() { live?.let { screen = if (it.restEnd > System.currentTimeMillis()) Screen.REST else Screen.SET } }

    private fun update(f: (Live) -> Live) { live = live?.let(f); saveLive() }

    /** Cambia el peso o las repeticiones de la serie actual. Las series siguientes sin hacer
     *  que tenían el mismo valor cambian con ella (subes el peso una vez para todo el ejercicio). */
    fun adjust(kg: Boolean, delta: Double) = update { l ->
        val e = l.ex[l.exIdx]
        val cur = e.sets[l.setIdx]
        val old: Any? = if (kg) cur.kg else cur.reps
        val sets = e.sets.mapIndexed { j, s ->
            val same = if (kg) s.kg == old else s.reps == old
            if (j == l.setIdx || (j > l.setIdx && !s.done && same)) {
                if (kg) s.copy(kg = ((s.kg ?: 0.0) + delta).coerceIn(0.0, 999.0).let { v -> if (v <= 0.0) null else Math.round(v * 100) / 100.0 })
                else s.copy(reps = (s.reps + delta.toInt()).coerceIn(0, if (e.timed) 7200 else 999))
            } else s
        }
        l.copy(ex = l.ex.toMutableList().also { it[l.exIdx] = e.copy(sets = sets) })
    }

    private fun Live.next(): Pair<Int, Int>? {
        val e = ex[exIdx]
        e.sets.indexOfFirst { !it.done }.takeIf { it >= 0 }?.let { return exIdx to it }
        for (k in 1 until ex.size) {
            val i = (exIdx + k) % ex.size
            val j = ex[i].sets.indexOfFirst { !it.done }
            if (j >= 0) return i to j
        }
        return null
    }

    /** Marca (o desmarca) la serie actual. Tras marcarla, empieza el descanso. */
    fun toggleSet() {
        val l = live ?: return
        val e = l.ex[l.exIdx]
        val wasDone = e.sets[l.setIdx].done
        val ex = l.ex.toMutableList().also { list ->
            list[l.exIdx] = e.copy(sets = e.sets.mapIndexed { j, s -> if (j == l.setIdx) s.copy(done = !wasDone) else s })
        }
        var n = l.copy(ex = ex)
        haptics.click()
        if (wasDone) { live = n; saveLive(); return }
        val nx = n.next()
        if (nx == null) { live = n; saveLive(); screen = Screen.SUMMARY; return }
        n = n.copy(exIdx = nx.first, setIdx = nx.second)
        if (e.rest > 0) {
            n = n.copy(restEnd = System.currentTimeMillis() + e.rest * 1000L, restTotal = e.rest)
            live = n; saveLive()
            screen = Screen.REST
            runRest()
        } else { live = n; saveLive() }
    }

    private fun runRest() {
        restJob?.cancel()
        restJob = scope.launch {
            var lastTick = -1
            while (isActive) {
                val l = live ?: break
                val left = (l.restEnd - System.currentTimeMillis()) / 1000f
                restLeft = left.coerceAtLeast(0f)
                if (left <= 0f) { haptics.done(); endRest(); break }
                val sec = ceil(left).toInt()
                if (sec in 1..3 && sec != lastTick) { lastTick = sec; haptics.tick() }
                delay(100)
            }
        }
    }

    private fun endRest() {
        update { it.copy(restEnd = 0, restTotal = 0) }
        if (screen == Screen.REST) screen = Screen.SET
    }

    fun addRest(secs: Int) = update { it.copy(restEnd = it.restEnd + secs * 1000L, restTotal = it.restTotal + secs) }

    fun skipRest() { restJob?.cancel(); haptics.click(); endRest() }

    fun jumpTo(exIdx: Int) {
        update { l ->
            val j = l.ex[exIdx].sets.indexOfFirst { !it.done }.let { if (it < 0) l.ex[exIdx].sets.size - 1 else it }
            l.copy(exIdx = exIdx, setIdx = j)
        }
        screen = if ((live?.restEnd ?: 0) > System.currentTimeMillis()) Screen.REST else Screen.SET
    }

    /** Añade una serie más al ejercicio actual (copia de la última). */
    fun addSet(exIdx: Int) = update { l ->
        val e = l.ex[exIdx]
        val s = e.sets.last().copy(done = false)
        l.copy(ex = l.ex.toMutableList().also { it[exIdx] = e.copy(sets = e.sets + s) })
    }

    fun discard() {
        restJob?.cancel()
        live = null; saveLive()
        screen = Screen.HOME
    }

    /** Envía el entreno al móvil y deja los pesos de hoy como "la última vez" para la próxima. */
    fun finishGym() {
        val l = live ?: return
        restJob?.cancel()
        val json = l.sessionJson(System.currentTimeMillis())
        data = data.copy(routines = data.routines.map { r ->
            if (r.id != l.r) r else r.copy(ex = r.ex.map { e ->
                val done = l.ex.firstOrNull { it.x == e.x }?.sets?.filter { it.done }.orEmpty()
                if (done.isEmpty()) e else e.copy(sets = e.sets.indices.map { j -> (done.getOrNull(j) ?: done.last()).copy(done = false) })
            })
        })
        saveData()
        sync.sendSession(l.id, json) { ok -> sentOk = ok }
        live = null; saveLive()
        haptics.done()
        screen = Screen.SENT
        scope.launch { delay(3500); if (screen == Screen.SENT) screen = Screen.HOME }
    }
}
