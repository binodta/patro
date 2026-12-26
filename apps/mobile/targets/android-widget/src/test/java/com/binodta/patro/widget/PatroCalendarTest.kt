package com.binodta.patro.widget

import java.io.File
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/**
 * The widget's lookup against data/golden/days.json, generated from the Go
 * engine, on every day in the range (.arch/0001 §9): the same fixture the TS
 * lookup is tested against, so the two can never disagree.
 */
class PatroCalendarTest {
    // Unit tests run in android/app, four levels below the repo root.
    private val data = File("../../../../data")
    private val range = PatroCalendar.parseRange(File(data, "range.json").readText())

    @Test
    fun everyGoldenDayMatches() {
        val golden = JSONObject(File(data, "golden/days.json").readText())
        var checked = 0
        for (ad in golden.keys()) {
            val want = golden.getJSONArray(ad)
            val day = PatroCalendar.epochDay(ad)
            val got = PatroCalendar.toBS(range, day)
            assertEquals(ad, PatroCalendar.BSDate(want.getInt(0), want.getInt(1), want.getInt(2)), got)
            assertEquals(ad, day, PatroCalendar.toEpochDay(range, got!!))
            val (y, m, d) = ad.split("-").map { it.toInt() }
            assertEquals(ad, PatroCalendar.ADDate(y, m, d), PatroCalendar.toAD(day))
            checked++
        }
        assert(checked > 36_000) { "only $checked golden days" }
    }

    @Test
    fun outsideTheRangeIsNull() {
        assertNull(PatroCalendar.toBS(range, PatroCalendar.epochDay("1930-01-01")))
        assertNull(PatroCalendar.toBS(range, PatroCalendar.epochDay("2040-01-01")))
    }

    @Test
    fun theNepalDayTurnsAt1815Utc() {
        val before = PatroCalendar.epochDay("2026-12-22") * 86_400_000L + (18 * 60 + 14) * 60_000L
        assertEquals(PatroCalendar.epochDay("2026-12-22"), PatroCalendar.nepalEpochDay(before))
        assertEquals(PatroCalendar.epochDay("2026-12-23"), PatroCalendar.nepalEpochDay(before + 60_000L))
        assertEquals(before + 60_000L, PatroCalendar.nextNepalMidnight(before))
        assertEquals(2, PatroCalendar.weekday(PatroCalendar.epochDay("2026-12-22"))) // a Tuesday
    }

    @Test
    fun publicHolidaysFollowTheOfficialList() {
        val events = PatroCalendar.parseEvents(File(data, "events/2083.json").readText())
        val constitutionDay = PatroCalendar.BSDate(2083, 6, 3) // a Saturday, on the official list
        val womensDay = PatroCalendar.BSDate(2083, 11, 24) // for everyone, by the Gazette
        val teej = PatroCalendar.BSDate(2083, 5, 29) // for women only
        assertEquals(true, PatroCalendar.isPublicHoliday(events.on(constitutionDay), events, 6))
        assertEquals(true, PatroCalendar.isPublicHoliday(events.on(womensDay), events, 1))
        assertEquals(false, PatroCalendar.isPublicHoliday(events.on(teej), events, 1))
        assertEquals("women", events.on(teej)?.scope)
    }

    @Test
    fun sundaysAreOffButAreNotHolidays() {
        val events = PatroCalendar.parseEvents(File(data, "events/2083.json").readText())
        val sunday = events.on(PatroCalendar.BSDate(2083, 9, 12)) // 2026-12-27
        assertEquals(true, sunday?.dayOff)
        assertEquals(false, PatroCalendar.isPublicHoliday(sunday, events, 0))
        assertEquals(false, events.on(PatroCalendar.BSDate(2083, 9, 11))?.dayOff) // the Saturday
    }
}
