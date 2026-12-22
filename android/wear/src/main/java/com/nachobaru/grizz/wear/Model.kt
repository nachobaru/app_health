package com.nachobaru.grizz.wear

import org.json.JSONArray
import org.json.JSONObject

// Datos que el móvil manda al reloj (ruta /grizz/sync de la Data Layer):
// {presets:[{id,name,prep,work,rest,rounds,sets,setRest}],
//  routines:[{id,name,ex:[{x,n,t,rest,sets:[{kg,reps}]}]}]}
// t:1 = ejercicio de tiempo: reps son segundos.
// En cada ejercicio de una rutina, sets ya trae el peso y las repeticiones de la última vez.

data class Preset(
    val id: String, val name: String,
    val prep: Int, val work: Int, val rest: Int,
    val rounds: Int, val sets: Int, val setRest: Int,
) {
    val totalSecs get() = prep + sets * (rounds * work + (rounds - 1) * rest) + (sets - 1) * setRest
}

data class SetVal(val kg: Double?, val reps: Int, val done: Boolean = false)

data class ExDef(val x: String, val n: String, val rest: Int, val sets: List<SetVal>, val timed: Boolean = false)

data class Routine(val id: String, val name: String, val ex: List<ExDef>)

data class SyncData(val presets: List<Preset>, val routines: List<Routine>, val at: Long)

/** Entreno de musculación en curso en el reloj. */
data class Live(
    val id: String, val r: String, val name: String, val start: Long,
    val ex: List<ExDef>,
    val exIdx: Int = 0, val setIdx: Int = 0,
    /** Fin del descanso (System.currentTimeMillis) o 0 si no hay descanso. */
    val restEnd: Long = 0, val restTotal: Int = 0,
)

val DEFAULT_PRESETS = listOf(
    Preset("abs", "Abs", 10, 20, 10, 8, 2, 60),
    Preset("fuerza", "Fuerza", 10, 40, 20, 6, 3, 90),
)

private fun JSONObject.str(k: String, d: String = "") = if (has(k) && !isNull(k)) optString(k, d) else d
private fun JSONObject.int(k: String, d: Int = 0): Int {
    val v = opt(k) ?: return d
    return when (v) { is Number -> v.toInt(); is String -> v.replace(',', '.').toDoubleOrNull()?.toInt() ?: d; else -> d }
}
private fun JSONObject.dbl(k: String): Double? {
    val v = opt(k) ?: return null
    return when (v) { is Number -> v.toDouble(); is String -> v.replace(',', '.').toDoubleOrNull(); else -> null }
}
private fun JSONArray?.objs(): List<JSONObject> = if (this == null) emptyList() else (0 until length()).mapNotNull { optJSONObject(it) }

fun parseSets(a: JSONArray?) = a.objs().map { SetVal(it.dbl("kg")?.takeIf { k -> k > 0 }, it.int("reps", 0), it.optBoolean("done", false)) }

fun parseEx(o: JSONObject) = ExDef(o.str("x"), o.str("n", "Ejercicio"), o.int("rest", 90), parseSets(o.optJSONArray("sets")).ifEmpty { listOf(SetVal(null, 10)) }, o.int("t") == 1)

fun parseSync(json: String, at: Long): SyncData? = try {
    val o = JSONObject(json)
    SyncData(
        presets = o.optJSONArray("presets").objs().map {
            Preset(it.str("id"), it.str("name", "Rutina"), it.int("prep"), it.int("work", 20).coerceAtLeast(1), it.int("rest"),
                it.int("rounds", 1).coerceAtLeast(1), it.int("sets", 1).coerceAtLeast(1), it.int("setRest"))
        },
        routines = o.optJSONArray("routines").objs().map { r ->
            Routine(r.str("id"), r.str("name", "Rutina"), r.optJSONArray("ex").objs().map(::parseEx))
        }.filter { it.ex.isNotEmpty() },
        at = at,
    )
} catch (e: Exception) { null }

fun SetVal.toJson(withDone: Boolean = true) = JSONObject().apply {
    put("kg", kg ?: "")
    put("reps", reps)
    if (withDone) put("done", done)
}

fun ExDef.toJson() = JSONObject().apply {
    put("x", x); put("n", n); put("t", if (timed) 1 else 0); put("rest", rest)
    put("sets", JSONArray().apply { sets.forEach { put(it.toJson()) } })
}

fun Live.toJson() = JSONObject().apply {
    put("id", id); put("r", r); put("name", name); put("start", start)
    put("exIdx", exIdx); put("setIdx", setIdx); put("restEnd", restEnd); put("restTotal", restTotal)
    put("ex", JSONArray().apply { ex.forEach { put(it.toJson()) } })
}.toString()

fun parseLive(json: String?): Live? = try {
    if (json == null) null else JSONObject(json).let { o ->
        Live(o.str("id"), o.str("r"), o.str("name"), o.optLong("start"),
            o.optJSONArray("ex").objs().map(::parseEx),
            o.int("exIdx"), o.int("setIdx"), o.optLong("restEnd"), o.int("restTotal"))
    }
} catch (e: Exception) { null }

/** Sesión terminada, con el mismo formato que training.sessions en la app del móvil. */
fun Live.sessionJson(end: Long): String {
    val cal = java.util.Calendar.getInstance().apply { timeInMillis = start }
    val date = "%04d-%02d-%02d".format(cal.get(java.util.Calendar.YEAR), cal.get(java.util.Calendar.MONTH) + 1, cal.get(java.util.Calendar.DAY_OF_MONTH))
    return JSONObject().apply {
        put("id", id); put("r", r); put("name", name); put("date", date)
        put("start", start); put("end", end); put("src", "watch")
        put("ex", JSONArray().apply {
            ex.forEach { e ->
                val done = e.sets.filter { it.done }
                if (done.isNotEmpty()) put(JSONObject().apply {
                    put("x", e.x); put("n", e.n); put("t", if (e.timed) 1 else 0)
                    put("sets", JSONArray().apply { done.forEach { put(it.toJson(withDone = false)) } })
                })
            }
        })
    }.toString()
}

val Live.doneSets get() = ex.sumOf { e -> e.sets.count { it.done } }
val Live.totalSets get() = ex.sumOf { it.sets.size }
val Live.volume get() = ex.filter { !it.timed }.sumOf { e -> e.sets.filter { it.done }.sumOf { (it.kg ?: 0.0) * it.reps } }

/** Repeticiones o, en los ejercicios de tiempo, segundos. */
fun ExDef.repsTxt(s: SetVal) = if (timed) "${s.reps} s" else s.reps.toString()

fun mmss(s: Int) = "%d:%02d".format(s / 60, s % 60)
fun kgTxt(kg: Double?): String {
    if (kg == null) return "–"
    return java.math.BigDecimal(kg).setScale(2, java.math.RoundingMode.HALF_UP).stripTrailingZeros().toPlainString().replace('.', ',')
}
