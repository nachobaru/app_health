package com.nachobaru.grizz.wear

import android.content.Context
import android.os.VibrationEffect
import android.os.Vibrator

/** Vibraciones distintas para no tener que mirar el reloj. */
class Haptics(ctx: Context) {
    @Suppress("DEPRECATION")
    private val v = ctx.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator

    private fun play(timings: LongArray) {
        // timings: pausa, vibra, pausa, vibra…
        val amps = IntArray(timings.size) { if (it % 2 == 0) 0 else 255 }
        try {
            v.vibrate(if (v.hasAmplitudeControl()) VibrationEffect.createWaveform(timings, amps, -1) else VibrationEffect.createWaveform(timings, -1))
        } catch (_: Exception) {}
    }

    /** ¡Dale! Empieza el trabajo: una vibración larga y fuerte. */
    fun work() = play(longArrayOf(0, 650))
    /** Descanso: dos toques cortos. */
    fun rest() = play(longArrayOf(0, 160, 120, 160))
    /** Cuenta atrás 3, 2, 1. */
    fun tick() = play(longArrayOf(0, 55))
    /** Fin del entreno o del descanso entre series. */
    fun done() = play(longArrayOf(0, 400, 150, 400, 150, 700))
    /** Toque de confirmación (serie hecha, botones). */
    fun click() = play(longArrayOf(0, 25))
}
