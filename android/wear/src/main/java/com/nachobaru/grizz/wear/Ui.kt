package com.nachobaru.grizz.wear

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.input.rotary.onRotaryScrollEvent
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.lazy.AutoCenteringParams
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.ScalingLazyListScope
import androidx.wear.compose.foundation.lazy.itemsIndexed
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

// Paleta Grizzly
val INK = Color(0xFF17120F)
val CARD = Color(0xFF2A211B)
val BONE = Color(0xFFF3ECE3)
val MUTED = Color(0x99F3ECE3)
val ORANGE = Color(0xFFFF5A1F)
val HONEY = Color(0xFFF2A93B)

val Barlow = FontFamily(Font(R.font.barlow_bold, FontWeight.Bold), Font(R.font.barlow_extrabold, FontWeight.ExtraBold))

@Composable
fun T(
    text: String, size: TextUnit, modifier: Modifier = Modifier, color: Color = BONE,
    weight: FontWeight = FontWeight.Normal, display: Boolean = false, align: TextAlign = TextAlign.Center,
    maxLines: Int = Int.MAX_VALUE, spacing: TextUnit = 0.sp,
) = BasicText(
    text, modifier,
    style = TextStyle(color = color, fontSize = size, fontWeight = weight, fontFamily = if (display) Barlow else FontFamily.Default,
        textAlign = align, letterSpacing = spacing, lineHeight = size * 1.05f),
    maxLines = maxLines, overflow = TextOverflow.Ellipsis,
)

private val noRipple @Composable get() = remember { MutableInteractionSource() }

@Composable
fun GrizzApp() {
    val view = LocalView.current
    val keep = Grizz.keepScreenOn
    DisposableEffect(keep) { view.keepScreenOn = keep; onDispose { } }
    Box(Modifier.fillMaxSize().background(INK)) {
        when (Grizz.screen) {
            Screen.HOME -> Home()
            Screen.TABATA -> Grizz.tabata?.let { TabataScreen(it) } ?: run { Grizz.screen = Screen.HOME }
            Screen.SET -> Grizz.live?.let { SetScreen(it) } ?: run { Grizz.screen = Screen.HOME }
            Screen.REST -> Grizz.live?.let { RestScreen(it) } ?: run { Grizz.screen = Screen.HOME }
            Screen.EXLIST -> Grizz.live?.let { ExList(it) } ?: run { Grizz.screen = Screen.HOME }
            Screen.SUMMARY -> Grizz.live?.let { Summary(it) } ?: run { Grizz.screen = Screen.HOME }
            Screen.SENT -> Sent()
        }
    }
}

// ---------------- piezas ----------------

enum class Ico { PLAY, PESA, CHECK }

@Composable
fun IconDraw(ico: Ico, color: Color, modifier: Modifier) = Canvas(modifier) {
    val w = size.width; val h = size.height
    when (ico) {
        Ico.PLAY -> drawPath(Path().apply { moveTo(w * .3f, h * .2f); lineTo(w * .82f, h * .5f); lineTo(w * .3f, h * .8f); close() }, color)
        Ico.PESA -> {
            drawRect(color, Offset(w * .28f, h * .45f), Size(w * .44f, h * .1f))
            drawRoundRect(color, Offset(w * .12f, h * .25f), Size(w * .14f, h * .5f), androidx.compose.ui.geometry.CornerRadius(w * .04f))
            drawRoundRect(color, Offset(w * .74f, h * .25f), Size(w * .14f, h * .5f), androidx.compose.ui.geometry.CornerRadius(w * .04f))
            drawRect(color, Offset(w * .02f, h * .38f), Size(w * .1f, h * .24f))
            drawRect(color, Offset(w * .88f, h * .38f), Size(w * .1f, h * .24f))
        }
        Ico.CHECK -> drawPath(Path().apply { moveTo(w * .2f, h * .52f); lineTo(w * .42f, h * .74f); lineTo(w * .82f, h * .3f) }, color,
            style = Stroke(width = w * .13f, cap = StrokeCap.Round, join = androidx.compose.ui.graphics.StrokeJoin.Round))
    }
}

@Composable
fun Chip(title: String, sub: String? = null, accent: Boolean = false, ico: Ico? = null, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(26.dp)).background(if (accent) ORANGE else CARD)
            .clickable { onClick() }.padding(horizontal = 12.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (ico != null) {
            Box(Modifier.size(28.dp).clip(CircleShape).background(if (accent) INK else ORANGE), contentAlignment = Alignment.Center) {
                IconDraw(ico, if (accent) ORANGE else INK, Modifier.size(16.dp))
            }
            Spacer(Modifier.width(9.dp))
        }
        Column(Modifier.weight(1f)) {
            T(title, 15.sp, color = if (accent) INK else BONE, weight = FontWeight.SemiBold, align = TextAlign.Start, maxLines = 1)
            if (sub != null) T(sub, 11.sp, color = if (accent) INK.copy(alpha = .75f) else MUTED, align = TextAlign.Start, maxLines = 1)
        }
    }
}

@Composable
fun Label(text: String, color: Color = HONEY) =
    T(text.uppercase(), 12.sp, Modifier.fillMaxWidth().padding(top = 6.dp), color = color, weight = FontWeight.Bold, display = true, spacing = 1.5.sp)

@Composable
fun Ring(frac: Float, color: Color, modifier: Modifier = Modifier.fillMaxSize()) = Canvas(modifier.padding(3.dp)) {
    val sw = 6.dp.toPx()
    val inset = sw / 2
    val sz = Size(size.width - sw, size.height - sw)
    drawArc(color.copy(alpha = .2f), 0f, 360f, false, Offset(inset, inset), sz, style = Stroke(sw))
    drawArc(color, -90f, 360f * frac.coerceIn(0f, 1f), false, Offset(inset, inset), sz, style = Stroke(sw, cap = StrokeCap.Round))
}

@Composable
fun RoundBtn(size: Int, bg: Color, onClick: () -> Unit, content: @Composable () -> Unit) =
    Box(Modifier.size(size.dp).clip(CircleShape).background(bg).clickable { onClick() }, contentAlignment = Alignment.Center) { content() }

@Composable
fun WearList(content: ScalingLazyListScope.() -> Unit) {
    val state = rememberScalingLazyListState(initialCenterItemIndex = 0)
    ScalingLazyColumn(
        modifier = Modifier.fillMaxSize(),
        state = state,
        autoCentering = AutoCenteringParams(itemIndex = 0),
        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 24.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
        content = content,
    )
}

// ---------------- Inicio ----------------

@Composable
fun Home() {
    val d = Grizz.data
    val live = Grizz.live
    WearList {
        item {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                T("GRIZZ", 26.sp, color = ORANGE, weight = FontWeight.ExtraBold, display = true, spacing = 2.sp)
                T("BY BARU", 10.sp, color = MUTED, weight = FontWeight.SemiBold, display = true, spacing = 2.sp)
            }
        }
        if (live != null) item {
            Chip("Continuar", "${live.name} · ${live.doneSets}/${live.totalSets} series", accent = true, ico = Ico.PESA) { Grizz.resume() }
        }
        item { Label("TABATA") }
        d.presets.forEach { p ->
            item { Chip(p.name, "${p.work}s/${p.rest}s · ${p.rounds}×${p.sets} · ${mmss(p.totalSecs)}", ico = Ico.PLAY) { Grizz.startTabata(p) } }
        }
        item { Label("Musculación") }
        if (d.routines.isEmpty()) item {
            T("Crea una rutina en Grizz en el móvil y aparecerá aquí.", 12.sp, Modifier.padding(horizontal = 8.dp), color = MUTED)
        }
        d.routines.forEach { r ->
            item {
                val n = r.ex.size
                Chip(r.name, "$n ${if (n == 1) "ejercicio" else "ejercicios"} · ${r.ex.sumOf { it.sets.size }} series", ico = Ico.PESA) { Grizz.startGym(r) }
            }
        }
        item {
            val txt = if (d.at == 0L) "Abre Grizz en el móvil para pasar tus rutinas al reloj"
            else "Sincronizado " + SimpleDateFormat("d MMM, HH:mm", Locale("es", "ES")).format(Date(d.at))
            T(txt, 10.sp, Modifier.padding(top = 4.dp, start = 10.dp, end = 10.dp), color = MUTED)
        }
    }
}

// ---------------- TABATA ----------------

@Composable
fun TabataScreen(t: TabataRun) {
    BackHandler { if (t.running && !t.finished) Grizz.toggleTabata() else Grizz.stopTabata() }
    if (t.finished) {
        Column(Modifier.fillMaxSize().padding(18.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
            T("¡HECHO!", 40.sp, color = ORANGE, weight = FontWeight.ExtraBold, display = true)
            T(t.p.name, 15.sp, weight = FontWeight.SemiBold, maxLines = 1)
            T("${mmss(t.total)} · ${t.p.rounds * t.p.sets} intervalos", 12.sp, color = MUTED)
            Spacer(Modifier.height(10.dp))
            Chip("Volver", accent = true) { Grizz.stopTabata() }
        }
        return
    }
    val ph = t.phase
    val (bg, ink) = when (ph.kind) {
        Kind.WORK -> ORANGE to INK
        Kind.REST -> HONEY to INK
        else -> INK to BONE
    }
    Box(
        Modifier.fillMaxSize().background(bg).clickable(interactionSource = noRipple, indication = null) { if (t.running) Grizz.toggleTabata() },
        contentAlignment = Alignment.Center,
    ) {
        Ring(t.left / ph.secs, if (ph.kind == Kind.PREP || ph.kind == Kind.SETREST) ORANGE else ink)
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            T(ph.kind.label.uppercase(), 17.sp, color = ink, weight = FontWeight.ExtraBold, display = true, spacing = 1.sp)
            T(maxOf(0, kotlin.math.ceil(t.left).toInt()).toString(), 86.sp, color = ink, weight = FontWeight.ExtraBold, display = true)
            val info = when (ph.kind) {
                Kind.PREP -> t.p.name.uppercase()
                Kind.SETREST -> "SERIE ${ph.set + 1} DE ${t.p.sets} A CONTINUACIÓN"
                else -> "RONDA ${ph.round}/${t.p.rounds}" + if (t.p.sets > 1) " · SERIE ${ph.set}/${t.p.sets}" else ""
            }
            T(info, 13.sp, Modifier.padding(horizontal = 26.dp), color = ink, weight = FontWeight.Bold, display = true, maxLines = 2)
            T("Quedan ${mmss(t.remaining)}", 11.sp, color = ink.copy(alpha = .75f))
        }
        if (!t.running) {
            Column(
                Modifier.fillMaxSize().background(INK.copy(alpha = .88f)),
                verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                T("PAUSA", 22.sp, color = HONEY, weight = FontWeight.ExtraBold, display = true, spacing = 2.sp)
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    RoundBtn(48, CARD, { Grizz.stopTabata() }) { Box(Modifier.size(16.dp).clip(RoundedCornerShape(3.dp)).background(BONE)) }
                    RoundBtn(62, ORANGE, { Grizz.toggleTabata() }) { IconDraw(Ico.PLAY, INK, Modifier.size(28.dp)) }
                }
                Spacer(Modifier.height(8.dp))
                T("Terminar · Seguir", 11.sp, color = MUTED)
            }
        }
    }
}

// ---------------- Musculación: serie actual ----------------

@Composable
fun SetScreen(l: Live) {
    BackHandler { Grizz.screen = Screen.HOME }
    val e = l.ex[l.exIdx]
    val s = e.sets[l.setIdx]
    var kgSel by remember(l.exIdx, l.setIdx) { mutableStateOf(s.kg != null) }
    var acc by remember { mutableFloatStateOf(0f) }
    val fr = remember { FocusRequester() }
    LaunchedEffect(Unit) { fr.requestFocus() }
    val step = if (kgSel) 2.5 else if (e.timed) 5.0 else 1.0

    Column(
        Modifier.fillMaxSize()
            // La corona ajusta el valor seleccionado (kg de medio en medio, reps de una en una).
            .onRotaryScrollEvent { ev ->
                acc += ev.verticalScrollPixels
                while (acc >= 36f) { acc -= 36f; Grizz.adjust(kgSel, if (kgSel) 0.5 else 1.0) }
                while (acc <= -36f) { acc += 36f; Grizz.adjust(kgSel, if (kgSel) -0.5 else -1.0) }
                true
            }
            .focusRequester(fr).focusable()
            .padding(horizontal = 14.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        T(e.n, 14.sp, Modifier.padding(horizontal = 16.dp), weight = FontWeight.SemiBold, maxLines = 2)
        T("SERIE ${l.setIdx + 1} DE ${e.sets.size}" + if (s.done) " · HECHA" else "", 12.sp, color = HONEY, weight = FontWeight.Bold, display = true, spacing = 1.sp)
        Spacer(Modifier.height(4.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            ValueBox(kgTxt(s.kg), "kg", kgSel) { kgSel = true }
            T("×", 22.sp, Modifier.padding(horizontal = 4.dp), color = MUTED, weight = FontWeight.Bold, display = true)
            ValueBox(s.reps.toString(), if (e.timed) "seg" else "reps", !kgSel) { kgSel = false }
        }
        Spacer(Modifier.height(6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
            RoundBtn(38, CARD, { Grizz.adjust(kgSel, -step) }) { T("−", 22.sp, weight = FontWeight.Bold, display = true) }
            RoundBtn(54, if (s.done) CARD else ORANGE, { Grizz.toggleSet() }) {
                if (s.done) T("Deshacer", 10.sp, weight = FontWeight.SemiBold) else IconDraw(Ico.CHECK, INK, Modifier.size(28.dp))
            }
            RoundBtn(38, CARD, { Grizz.adjust(kgSel, step) }) { T("+", 22.sp, weight = FontWeight.Bold, display = true) }
        }
        Spacer(Modifier.height(6.dp))
        T("Ejercicio ${l.exIdx + 1}/${l.ex.size} · ${l.doneSets}/${l.totalSets} ›", 11.sp,
            Modifier.clip(RoundedCornerShape(12.dp)).clickable { Grizz.screen = Screen.EXLIST }.padding(horizontal = 10.dp, vertical = 4.dp),
            color = MUTED)
    }
}

@Composable
fun ValueBox(v: String, unit: String, sel: Boolean, onClick: () -> Unit) {
    Column(
        Modifier.width(64.dp).clip(RoundedCornerShape(14.dp))
            .then(if (sel) Modifier.border(2.dp, ORANGE, RoundedCornerShape(14.dp)) else Modifier)
            .background(if (sel) ORANGE.copy(alpha = .12f) else Color.Transparent)
            .clickable { onClick() }.padding(vertical = 2.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        T(v, 32.sp, color = if (sel) BONE else BONE.copy(alpha = .85f), weight = FontWeight.ExtraBold, display = true, maxLines = 1)
        T(unit, 10.sp, color = if (sel) ORANGE else MUTED)
    }
}

// ---------------- Musculación: descanso ----------------

@Composable
fun RestScreen(l: Live) {
    BackHandler { Grizz.screen = Screen.HOME }
    val left = Grizz.restLeft
    val e = l.ex[l.exIdx]
    val s = e.sets[l.setIdx]
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        Ring(if (l.restTotal > 0) left / l.restTotal else 0f, HONEY)
        Column(Modifier.padding(horizontal = 22.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            T("DESCANSO", 14.sp, color = HONEY, weight = FontWeight.ExtraBold, display = true, spacing = 2.sp)
            val sec = kotlin.math.ceil(left).toInt()
            T(if (sec >= 60) mmss(sec) else sec.toString(), 64.sp, weight = FontWeight.ExtraBold, display = true)
            T("Siguiente: ${e.n}", 11.sp, color = MUTED, maxLines = 1)
            T("Serie ${l.setIdx + 1} · ${if (s.kg != null) kgTxt(s.kg) + " kg × " else ""}${e.repsTxt(s)}", 11.sp, color = MUTED, maxLines = 1)
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                RoundBtn(44, CARD, { Grizz.addRest(15) }) { T("+15", 15.sp, weight = FontWeight.ExtraBold, display = true) }
                RoundBtn(44, ORANGE, { Grizz.skipRest() }) { T("Ya", 15.sp, color = INK, weight = FontWeight.ExtraBold, display = true) }
            }
        }
    }
}

// ---------------- Musculación: lista de ejercicios ----------------

@Composable
fun ExList(l: Live) {
    BackHandler { Grizz.resume() }
    var arm by remember { mutableStateOf(false) }
    WearList {
        item { T(l.name, 17.sp, weight = FontWeight.ExtraBold, display = true, maxLines = 1) }
        item { T("${l.doneSets}/${l.totalSets} series · ${((System.currentTimeMillis() - l.start) / 60000).coerceAtLeast(1)} min", 11.sp, color = MUTED) }
        itemsIndexed(l.ex) { i, e ->
            val done = e.sets.count { it.done }
            Chip(e.n, "$done/${e.sets.size} series" + if (done == e.sets.size) " ✓" else "", accent = i == l.exIdx) { Grizz.jumpTo(i) }
        }
        item { Chip("+ Serie extra", "En ${l.ex[l.exIdx].n}") { Grizz.addSet(l.exIdx); Grizz.resume() } }
        item { Chip("Terminar entreno", "Ver resumen y guardar", accent = true, ico = Ico.CHECK) { Grizz.screen = Screen.SUMMARY } }
        item { Chip(if (arm) "Toca otra vez para descartar" else "Descartar entreno") { if (arm) Grizz.discard() else arm = true } }
    }
}

// ---------------- Musculación: resumen ----------------

@Composable
fun Summary(l: Live) {
    BackHandler { Grizz.resume() }
    val mins = ((System.currentTimeMillis() - l.start) / 60000).coerceAtLeast(1)
    WearList {
        item { T(if (l.doneSets > 0) "¡ENTRENO HECHO!" else "SIN SERIES", 22.sp, color = ORANGE, weight = FontWeight.ExtraBold, display = true) }
        item { T(l.name, 14.sp, weight = FontWeight.SemiBold, maxLines = 1) }
        item {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                Stat("$mins", "min"); Stat("${l.doneSets}", "series"); Stat(kgTxt(Math.round(l.volume).toDouble()), "kg")
            }
        }
        if (l.doneSets > 0) {
            item { Chip("Guardar en Grizz", "Se envía al móvil", accent = true, ico = Ico.CHECK) { Grizz.finishGym() } }
            item { Chip("Seguir entrenando") { Grizz.resume() } }
        } else {
            item { T("Marca al menos una serie, o descarta el entreno.", 12.sp, color = MUTED) }
            item { Chip("Seguir entrenando", accent = true) { Grizz.resume() } }
            item { Chip("Descartar") { Grizz.discard() } }
        }
    }
}

@Composable
fun Stat(v: String, l: String) = Column(horizontalAlignment = Alignment.CenterHorizontally) {
    T(v, 24.sp, weight = FontWeight.ExtraBold, display = true)
    T(l, 10.sp, color = MUTED)
}

@Composable
fun Sent() {
    Column(
        Modifier.fillMaxSize().clickable { Grizz.screen = Screen.HOME }.padding(22.dp),
        verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(Modifier.size(56.dp).clip(CircleShape).background(ORANGE), contentAlignment = Alignment.Center) { IconDraw(Ico.CHECK, INK, Modifier.size(30.dp)) }
        Spacer(Modifier.height(8.dp))
        T(if (Grizz.sentOk) "Guardado" else "Pendiente", 20.sp, weight = FontWeight.ExtraBold, display = true)
        T(if (Grizz.sentOk) "Aparecerá en tu historial de Grizz en el móvil." else "Se enviará al móvil cuando se conecte.", 12.sp, color = MUTED)
    }
}
