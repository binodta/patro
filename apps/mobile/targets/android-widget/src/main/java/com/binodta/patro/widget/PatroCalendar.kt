package com.binodta.patro.widget

import org.json.JSONObject

/**
 * The widget's copy of the calendar lookup (.arch/0001 D2, D5): it reads the
 * generated range.json and events/<year>.json and does only date arithmetic
 * over each month's start_ad and length. No BS table, no BS rules. It is the
 * documented compromise of §6: a port of packages/core's lookup, kept honest
 * by PatroCalendarTest against data/golden/days.json on every day.
 */
object PatroCalendar {
    private const val DAY_MS = 86_400_000L

    /** Nepal is a fixed +05:45 with no daylight saving. */
    private const val NEPAL_OFFSET_MS = (5 * 60 + 45) * 60_000L

    data class BSDate(val year: Int, val month: Int, val day: Int)

    /** A Gregorian (AD) day: month 1-12. */
    data class ADDate(val year: Int, val month: Int, val day: Int)

    data class Month(val year: Int, val month: Int, val startEpochDay: Long, val days: Int)

    class Range(val months: List<Month>, val namesNe: List<String>, val namesEn: List<String>) {
        fun month(year: Int, month: Int): Month? = months.firstOrNull { it.year == year && it.month == month }
    }

    data class Event(val tithi: String?, val festival: String?, val holiday: Boolean, val scope: String?, val dayOff: Boolean = false)

    class Events(val year: Int, val official: Boolean, val days: Map<String, Event>) {
        fun on(date: BSDate): Event? = if (date.year == year) days["${date.month}-${date.day}"] else null
    }

    fun parseRange(json: String): Range {
        val root = JSONObject(json)
        val names = root.getJSONObject("month_names").getJSONArray("ne")
        val namesEn = root.getJSONObject("month_names").getJSONArray("en")
        val years = root.getJSONObject("years")
        val months = mutableListOf<Month>()
        for (key in years.keys()) {
            val list = years.getJSONArray(key)
            for (i in 0 until list.length()) {
                val m = list.getJSONObject(i)
                months += Month(key.toInt(), m.getInt("m"), epochDay(m.getString("start_ad")), m.getInt("days"))
            }
        }
        months.sortBy { it.startEpochDay }
        return Range(months, List(names.length()) { names.getString(it) }, List(namesEn.length()) { namesEn.getString(it) })
    }

    fun parseEvents(json: String): Events {
        val root = JSONObject(json)
        val days = root.getJSONObject("days")
        val out = HashMap<String, Event>()
        for (key in days.keys()) {
            val d = days.getJSONObject(key)
            out[key] = Event(
                d.optString("tithi").ifEmpty { null },
                d.optString("festival").ifEmpty { null },
                d.optBoolean("holiday", false),
                d.optString("holiday_scope").ifEmpty { null },
                d.optBoolean("day_off", false),
            )
        }
        return Events(root.getInt("year"), root.optBoolean("official_holidays", false), out)
    }

    /** Days since 1970-01-01 for a `YYYY-MM-DD` day, by the civil calendar (no java.time: minSdk 24). */
    fun epochDay(iso: String): Long {
        val (y, m, d) = iso.split("-").map { it.toInt() }
        val yy = if (m <= 2) y - 1 else y
        val era = (if (yy >= 0) yy else yy - 399) / 400
        val yoe = yy - era * 400
        val doy = (153 * (m + if (m > 2) -3 else 9) + 2) / 5 + d - 1
        val doe = yoe * 365 + yoe / 4 - yoe / 100 + doy
        return era * 146_097L + doe - 719_468L
    }

    /** The civil (AD) date of a day number: the inverse of [epochDay]. */
    fun toAD(epochDay: Long): ADDate {
        val z = epochDay + 719_468L
        val era = Math.floorDiv(z, 146_097L)
        val doe = z - era * 146_097L
        val yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365
        val doy = doe - (365 * yoe + yoe / 4 - yoe / 100)
        val mp = (5 * doy + 2) / 153
        val d = (doy - (153 * mp + 2) / 5 + 1).toInt()
        val m = (if (mp < 10) mp + 3 else mp - 9).toInt()
        val y = (yoe + era * 400 + if (m <= 2) 1 else 0).toInt()
        return ADDate(y, m, d)
    }

    /** Today's day number in Nepal, for an instant. An instant after 18:15 UTC is already tomorrow. */
    fun nepalEpochDay(instantMs: Long): Long = Math.floorDiv(instantMs + NEPAL_OFFSET_MS, DAY_MS)

    /** The instant the next Nepal day starts: 18:15 UTC. */
    fun nextNepalMidnight(instantMs: Long): Long = (nepalEpochDay(instantMs) + 1) * DAY_MS - NEPAL_OFFSET_MS

    /** 0 = Sunday. 1970-01-01 was a Thursday. */
    fun weekday(epochDay: Long): Int = Math.floorMod(epochDay + 4, 7L).toInt()

    fun toBS(range: Range, epochDay: Long): BSDate? {
        var lo = 0
        var hi = range.months.size - 1
        var found = -1
        while (lo <= hi) {
            val mid = (lo + hi) ushr 1
            if (range.months[mid].startEpochDay <= epochDay) {
                found = mid
                lo = mid + 1
            } else {
                hi = mid - 1
            }
        }
        if (found < 0) return null
        val m = range.months[found]
        val offset = epochDay - m.startEpochDay
        if (offset >= m.days) return null
        return BSDate(m.year, m.month, offset.toInt() + 1)
    }

    fun toEpochDay(range: Range, date: BSDate): Long? {
        val m = range.month(date.year, date.month) ?: return null
        if (date.day < 1 || date.day > m.days) return null
        return m.startEpochDay + date.day - 1
    }

    /**
     * A public holiday for everyone. In a year with the government's list the
     * flag is exact; without one it is also set on every Saturday, so a
     * Saturday counts only when the list is official (.arch/0002).
     */
    fun isPublicHoliday(event: Event?, events: Events?, weekday: Int): Boolean =
        event?.holiday == true && event.festival != null && (weekday != 6 || events?.official == true)

    private val DIGITS = charArrayOf('०', '१', '२', '३', '४', '५', '६', '७', '८', '९')

    fun nepaliDigits(n: Int): String = n.toString().map { if (it in '0'..'9') DIGITS[it - '0'] else it }.joinToString("")

    val WEEKDAYS_NE = listOf("आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार")

    /** As packages/core's AD_MONTHS: our own names, never the phone's locale data. */
    val AD_MONTHS_NE = listOf("जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर")

    val AD_MONTHS_EN = listOf("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December")

    val WEEKDAYS_EN = listOf("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")
}
