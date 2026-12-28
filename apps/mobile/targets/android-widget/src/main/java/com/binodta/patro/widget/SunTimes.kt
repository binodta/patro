package com.binodta.patro.widget

import kotlin.math.PI
import kotlin.math.acos
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.tan

/**
 * Sunrise and sunset in Nepal time, the widget's copy of packages/core's
 * sun.ts (.arch/0026): the NOAA formulas, the Sun's centre 0.833° below the
 * horizon. SunTimesTest holds it to the same fixture as the TS, within two
 * minutes of a full ephemeris. Plain arithmetic, so it costs the widget
 * nothing measurable.
 */
object SunTimes {
    /** Kathmandu, the app's default city (packages/core CITIES[0]). */
    const val KATHMANDU_LAT = 27.7017
    const val KATHMANDU_LON = 85.3206

    private const val RAD = PI / 180
    private const val DAY_MS = 86_400_000L

    /** Minutes after Nepal midnight; null where the Sun does not rise or set. */
    data class Times(val rise: Int?, val set: Int?)

    /** On the Nepal day [epochDay] (days since 1970-01-01) at a place. */
    fun on(epochDay: Long, lat: Double, lon: Double): Times {
        val dayUtc = epochDay * DAY_MS
        fun local(m: Double?) = m?.let { (it + 345).roundToInt() }
        return Times(local(event(dayUtc, lat, lon, true)), local(event(dayUtc, lat, lon, false)))
    }

    private fun event(dayUtc: Long, lat: Double, lon: Double, rising: Boolean): Double? {
        var minutes = if (rising) 360 - 4 * lon else 1080 - 4 * lon
        repeat(2) {
            val (decl, eqTime) = sunAt(dayUtc + (minutes * 60_000).toLong())
            val cosH = cos(90.833 * RAD) / (cos(lat * RAD) * cos(decl)) - tan(lat * RAD) * tan(decl)
            if (cosH < -1 || cosH > 1) return null
            val h = acos(cosH) / RAD
            minutes = 720 - 4 * (lon + if (rising) h else -h) - eqTime
        }
        return minutes
    }

    /** The Sun's declination (radians) and the equation of time (minutes) at a UTC instant. */
    private fun sunAt(utc: Long): Pair<Double, Double> {
        val ad = PatroCalendar.toAD(Math.floorDiv(utc, DAY_MS))
        val yearStart = PatroCalendar.epochDay("%04d-01-01".format(ad.year)) * DAY_MS
        val leap = (ad.year % 4 == 0 && ad.year % 100 != 0) || ad.year % 400 == 0
        val g = 2 * PI / (if (leap) 366 else 365) * ((utc - yearStart).toDouble() / DAY_MS - 0.5)
        val eqTime = 229.18 * (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g) - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g))
        val decl = 0.006918 - 0.399912 * cos(g) + 0.070257 * sin(g) - 0.006758 * cos(2 * g) +
            0.000907 * sin(2 * g) - 0.002697 * cos(3 * g) + 0.00148 * sin(3 * g)
        return decl to eqTime
    }

    /** "6:53" on a 12-hour clock, in the widget's digits. */
    fun clock(minutes: Int, en: Boolean): String {
        val h24 = minutes / 60 % 24
        val h12 = if (h24 % 12 == 0) 12 else h24 % 12
        val text = "$h12:%02d".format(minutes % 60)
        return if (en) text else text.map { if (it in '0'..'9') "०१२३४५६७८९"[it - '0'] else it }.joinToString("")
    }
}
