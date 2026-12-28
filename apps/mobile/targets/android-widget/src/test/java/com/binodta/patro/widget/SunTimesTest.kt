package com.binodta.patro.widget

import java.io.File
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * The widget's sunrise and sunset against packages/core/fixtures/sun.json,
 * the full ephemeris the TS copy is tested against (.arch/0026).
 */
class SunTimesTest {
    // Four levels below the repo root, as PatroCalendarTest.
    private val fixture = File("../../../../packages/core/fixtures/sun.json")
    private val cities = mapOf("ktm" to (27.7017 to 85.3206), "brt" to (26.4525 to 87.2718), "dhn" to (28.6852 to 80.6216))

    @Test
    fun withinTwoMinutesOfTheEphemeris() {
        val days = JSONObject(fixture.readText()).getJSONObject("days")
        var worst = 0
        var checked = 0
        for (day in days.keys()) {
            val byCity = days.getJSONObject(day)
            for ((id, place) in cities) {
                val want = byCity.getJSONArray(id)
                val got = SunTimes.on(PatroCalendar.epochDay(day), place.first, place.second)
                worst = maxOf(worst, Math.abs(got.rise!! - want.getInt(0)), Math.abs(got.set!! - want.getInt(1)))
                checked++
            }
        }
        assert(checked > 1000) { "only $checked days" }
        assert(worst <= 2) { "worst difference $worst minutes" }
    }

    @Test
    fun sameAsTheTypeScriptOnADay() {
        // packages/core sun.ts gives 413 and 1037 for Kathmandu on 2026-12-28 (sunrise-sunset.org: 6:53 AM, 5:17 PM).
        assertEquals(SunTimes.Times(413, 1037), SunTimes.on(PatroCalendar.epochDay("2026-12-28"), SunTimes.KATHMANDU_LAT, SunTimes.KATHMANDU_LON))
        assertEquals("6:53", SunTimes.clock(413, true))
        assertEquals("५:०७", SunTimes.clock(1027, false))
    }
}
