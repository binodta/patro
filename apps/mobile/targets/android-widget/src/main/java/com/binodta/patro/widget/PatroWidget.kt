package com.binodta.patro.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.LocalContext
import androidx.glance.LocalSize
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.SizeMode
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.color.ColorProvider
import androidx.glance.unit.ColorProvider
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxHeight
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.File
import com.binodta.patro.widget.PatroCalendar.BSDate

/**
 * Today on the Home screen, as a printed patro: the BS day large, the month,
 * weekday, tithi and the AD date, and where there is width the next public holiday, in the
 * app's language. One row high it is a single line (Strip). The entries of the
 * phone's widget list (PatroWidgetReceiver) differ only in the size they start
 * at: the size alone picks the layout, so resizing one gives another. It reads the data on the device (WidgetData), never the
 * network (.arch/0001 §7).
 */
class PatroWidget : GlanceAppWidget() {
    companion object {
        private val SMALL = DpSize(110.dp, 110.dp)
        private val WIDE = DpSize(250.dp, 110.dp)

        /** From this height the wide widget has room for the holiday's date and the sun line both. */
        private val TALL = 150.dp
        private val WIDE_TALL = DpSize(250.dp, TALL)

        // One row high: roomy on most phones, compact on small ones and
        // sideways, and too low for a second line under STRIP_COMPACT.
        private val STRIP_WIDTHS = listOf(110.dp, 250.dp, 330.dp)
        private val STRIP_LOW = 40.dp
        private val STRIP_COMPACT = 52.dp
        private val STRIP_ROOMY = 64.dp
        private val STRIPS = STRIP_WIDTHS.flatMap { listOf(STRIP_LOW, STRIP_COMPACT, STRIP_ROOMY).map { height -> DpSize(it, height) } }
    }

    override val sizeMode = SizeMode.Responsive(setOf(SMALL, WIDE, WIDE_TALL) + STRIPS)

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val today = withContext(Dispatchers.IO) { WidgetData.snapshot(context, System.currentTimeMillis()) }
        provideContent { Content(today) }
    }

    @Composable
    private fun Content(today: WidgetData.Snapshot?) {
        val context = LocalContext.current
        val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
        val size = LocalSize.current
        val colors = today?.colors ?: Colors.PHONE
        val strip = size.height < SMALL.height
        var root = GlanceModifier.fillMaxSize().appWidgetBackground().background(colors.paper).cornerRadius(20.dp)
            .padding(horizontal = 16.dp, vertical = if (strip) 2.dp else 16.dp)
        if (open != null) root = root.clickable(actionStartActivity(open))
        if (today == null) {
            Column(root, verticalAlignment = Alignment.CenterVertically) {
                Text("पात्रो", style = TextStyle(color = colors.sindoor, fontSize = 20.sp, fontWeight = FontWeight.Bold))
            }
            return
        }
        val wide = size.width >= WIDE.width
        if (strip) {
            Strip(
                today,
                root,
                withNext = wide,
                withTithi = size.width >= STRIP_WIDTHS.last(),
                compact = size.height < STRIP_ROOMY,
                twoLines = size.height >= STRIP_COMPACT,
            )
            return
        }
        Row(root, verticalAlignment = Alignment.CenterVertically) {
            Day(today, withYear = wide)
            if (wide && today.next != null) {
                Spacer(GlanceModifier.width(16.dp))
                Next(today.next, today.en, today.colors, today.sun, GlanceModifier.defaultWeight())
            }
        }
    }

    @Composable
    private fun Day(today: WidgetData.Snapshot, withYear: Boolean) {
        val digits = digitsFor(today.en)
        Column(GlanceModifier.fillMaxHeight()) {
            Text(
                "${today.monthName} ${digits(today.date.year)}",
                style = TextStyle(color = today.colors.ink, fontSize = 15.sp, fontWeight = FontWeight.Bold),
                maxLines = 1,
            )
            DayNumeral(today, height = 56.dp, textSize = 56f)
            Spacer(GlanceModifier.defaultWeight())
            Text(weekdayName(today), style = TextStyle(color = today.colors.muted, fontSize = 13.sp), maxLines = 1)
            if (today.tithi != null) {
                Text(today.tithi, style = TextStyle(color = today.colors.ink, fontSize = 13.sp), maxLines = 1)
            }
            // Last, as in the app's hero: on a low widget it is the line cut off.
            Text(adText(today, withYear = withYear), style = TextStyle(color = today.colors.muted, fontSize = 13.sp), maxLines = 1)
        }
    }

    /** One row high: the numeral, the month (and AD date) over the weekday (and tithi), and the next holiday over its countdown. */
    @Composable
    private fun Strip(
        today: WidgetData.Snapshot,
        modifier: GlanceModifier,
        withNext: Boolean,
        withTithi: Boolean,
        compact: Boolean,
        twoLines: Boolean,
    ) {
        val day = weekdayName(today)
        val top = if (compact) 13.sp else 15.sp
        val bottom = if (compact) 11.sp else 13.sp
        Row(modifier, verticalAlignment = Alignment.CenterVertically) {
            if (compact) DayNumeral(today, height = 26.dp, textSize = 30f) else DayNumeral(today, height = 40.dp, textSize = 46f)
            Spacer(GlanceModifier.width(12.dp))
            Column {
                // Where there is width, the AD day and month follow the BS month, in place of the year.
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(today.monthName, style = TextStyle(color = today.colors.ink, fontSize = top, fontWeight = FontWeight.Bold), maxLines = 1)
                    if (withNext) {
                        Text("  ${adText(today, withYear = false)}", style = TextStyle(color = today.colors.muted, fontSize = top), maxLines = 1)
                    }
                }
                if (twoLines) {
                    Text(
                        if (withTithi && today.tithi != null) "$day, ${today.tithi}" else day,
                        style = TextStyle(color = today.colors.muted, fontSize = bottom),
                        maxLines = 1,
                    )
                }
            }
            if (withNext && today.next != null) {
                Spacer(GlanceModifier.width(20.dp))
                Column(GlanceModifier.defaultWeight()) {
                    Text(today.next.name, style = TextStyle(color = today.colors.sindoor, fontSize = top, fontWeight = FontWeight.Bold), maxLines = 1)
                    if (twoLines) Text(whenText(today.next, today.en), style = TextStyle(color = today.colors.muted, fontSize = bottom), maxLines = 1)
                }
            }
        }
    }

    /** Drawn at the size it is shown (textSize in dp): a scaled-down image would keep its full width. */
    @Composable
    private fun DayNumeral(today: WidgetData.Snapshot, height: Dp, textSize: Float) {
        val day = digitsFor(today.en)(today.date.day)
        Image(
            provider = ImageProvider(Numeral.render(LocalContext.current, day, textSize)),
            contentDescription = "${today.monthName} $day",
            modifier = GlanceModifier.height(height),
            colorFilter = ColorFilter.tint(if (today.red) today.colors.sindoor else today.colors.ink),
        )
    }

    @Composable
    private fun Next(next: WidgetData.NextHoliday, en: Boolean, colors: Colors, sun: SunTimes.Times, modifier: GlanceModifier) {
        val digits = digitsFor(en)
        Column(modifier.fillMaxHeight()) {
            Text(if (en) "Next public holiday" else "अर्को सार्वजनिक बिदा", style = TextStyle(color = colors.muted, fontSize = 13.sp), maxLines = 1)
            Spacer(GlanceModifier.height(4.dp))
            Text(next.name, style = TextStyle(color = colors.sindoor, fontSize = 15.sp, fontWeight = FontWeight.Bold), maxLines = 2)
            Spacer(GlanceModifier.defaultWeight())
            Text(whenText(next, en), style = TextStyle(color = colors.ink, fontSize = 15.sp, fontWeight = FontWeight.Bold), maxLines = 1)
            // The holiday's date where the widget is tall enough, then today's
            // sunrise and sunset for the app's city (.arch/0026).
            if (LocalSize.current.height >= TALL) {
                Text("${next.monthName} ${digits(next.date.day)}", style = TextStyle(color = colors.muted, fontSize = 13.sp), maxLines = 1)
            }
            Text(sunText(sun, en), style = TextStyle(color = colors.muted, fontSize = 13.sp), maxLines = 1)
        }
    }
}

/**
 * The printed-patro colours (design/references.md) on see-through paper, so the
 * wallpaper shows. The quiet text is stronger and the red further from the
 * paper than on the web, to stay readable over any wallpaper.
 */
class Colors private constructor(private val pick: (light: Color, dark: Color) -> ColorProvider) {
    val paper = pick(Color(0xA6FAFAF8), Color(0xA6121212))
    val ink = pick(Color(0xFF22223B), Color(0xFFE6E3DC))
    val muted = pick(Color(0xFF3C3B4F), Color(0xFFD4D1CA))
    val sindoor = pick(Color(0xFFA81410), Color(0xFFF59A90))

    companion object {
        val PHONE = Colors { light, dark -> ColorProvider(light, dark) }
        private val LIGHT = Colors { light, _ -> ColorProvider(light, light) }
        private val DARK = Colors { _, dark -> ColorProvider(dark, dark) }

        /** The theme chosen in the app, or the phone's while none is. */
        fun of(theme: String?): Colors = when (theme) {
            "light" -> LIGHT
            "dark" -> DARK
            else -> PHONE
        }
    }
}

/** Devanagari digits in Nepali, Latin in English, as on the web and in the app. */
internal fun digitsFor(en: Boolean): (Int) -> String = if (en) { n -> n.toString() } else PatroCalendar::nepaliDigits

internal fun weekdayName(today: WidgetData.Snapshot): String =
    (if (today.en) PatroCalendar.WEEKDAYS_EN else PatroCalendar.WEEKDAYS_NE)[today.weekday]

/** As packages/core's formatADDate: "25 December 2026", "२५ डिसेम्बर २०२६". */
internal fun adText(today: WidgetData.Snapshot, withYear: Boolean): String {
    val digits = digitsFor(today.en)
    val month = (if (today.en) PatroCalendar.AD_MONTHS_EN else PatroCalendar.AD_MONTHS_NE)[today.ad.month - 1]
    return if (withYear) "${digits(today.ad.day)} $month ${digits(today.ad.year)}" else "${digits(today.ad.day)} $month"
}

/** "☀ 6:53–5:17": today's sunrise and sunset, on a 12-hour clock as the app writes them. */
internal fun sunText(sun: SunTimes.Times, en: Boolean): String {
    val clock = { m: Int? -> if (m == null) "–" else SunTimes.clock(m, en) }
    return "☀ ${clock(sun.rise)}–${clock(sun.set)}"
}

private fun whenText(next: WidgetData.NextHoliday, en: Boolean): String = when {
    next.inDays == 0 -> if (en) "Today" else "आज"
    next.inDays == 1 -> if (en) "Tomorrow" else "भोलि"
    en -> "In ${next.inDays} days"
    else -> "${digitsFor(en)(next.inDays)} दिनमा"
}

/** The hero numeral in Eczar ExtraBold, drawn white so Glance can tint it for light and dark. */
internal object Numeral {
    private var face: Typeface? = null

    fun typeface(context: Context): Typeface =
        face ?: Typeface.createFromAsset(context.assets, "patro/PatroDisplay.ttf").also { face = it }

    fun render(context: Context, text: String, size: Float): Bitmap {
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.typeface = typeface(context)
            color = android.graphics.Color.WHITE
            textSize = size * context.resources.displayMetrics.density
        }
        val bounds = Rect()
        paint.getTextBounds(text, 0, text.length, bounds)
        val bitmap = Bitmap.createBitmap(bounds.width().coerceAtLeast(1), bounds.height().coerceAtLeast(1), Bitmap.Config.ARGB_8888)
        Canvas(bitmap).drawText(text, -bounds.left.toFloat(), -bounds.top.toFloat(), paint)
        return bitmap
    }
}

/**
 * What the widget shows. The data is the set the app downloaded, when
 * data/current.json in the app's files names one verified for this build's
 * bundled data (.arch/0004), and otherwise the bundled copy in assets/patro.
 * The language and theme are the app's, from settings.json. Any unreadable file means
 * the bundled data or Nepali, never an empty widget.
 */
object WidgetData {
    data class Snapshot(
        val en: Boolean,
        val colors: Colors,
        val date: BSDate,
        val ad: PatroCalendar.ADDate,
        val monthName: String,
        val weekday: Int,
        val tithi: String?,
        val festival: String?,
        val red: Boolean,
        val next: NextHoliday?,
        /** Today's sunrise and sunset at the app's city, Kathmandu until one is picked. */
        val sun: SunTimes.Times,
    )

    data class NextHoliday(val name: String, val date: BSDate, val monthName: String, val inDays: Int)

    /** Where one data set's files are read from, and its version. */
    private class Source(val version: String, val read: (String) -> String)

    private var cachedVersion: String? = null
    private var range: PatroCalendar.Range? = null
    private val events = HashMap<Int, PatroCalendar.Events?>()

    private fun bundled(context: Context): Source {
        val read = { path: String -> context.assets.open("patro/$path").bufferedReader().use { it.readText() } }
        return Source(JSONObject(read("manifest.json")).getString("version"), read)
    }

    private fun source(context: Context): Source {
        val bundled = bundled(context)
        return runCatching {
            val data = File(context.filesDir, "patro/data")
            val current = JSONObject(File(data, "current.json").readText())
            val version = current.getString("version")
            val dir = File(data, version)
            if (current.getString("base") != bundled.version || !File(dir, "range.json").isFile) return bundled
            Source(version) { path -> File(dir, path).readText() }
        }.getOrDefault(bundled)
    }

    /** The app's settings.json, or an empty object: Nepali, in the phone's theme. */
    private fun settings(context: Context): JSONObject =
        runCatching { JSONObject(File(context.filesDir, "patro/settings.json").readText()) }.getOrDefault(JSONObject())

    /** Parses the set once per version; a new set clears what the old one cached. */
    private fun load(context: Context): Pair<Source, PatroCalendar.Range> {
        var source = source(context)
        if (source.version != cachedVersion || range == null) {
            val parsed = runCatching { PatroCalendar.parseRange(source.read("range.json")) }.getOrNull()
                ?: bundled(context).also { source = it }.let { PatroCalendar.parseRange(it.read("range.json")) }
            range = parsed
            events.clear()
            cachedVersion = source.version
        }
        return source to range!!
    }

    private fun events(source: Source, year: Int): PatroCalendar.Events? = events.getOrPut(year) {
        runCatching { PatroCalendar.parseEvents(source.read("events/$year.json")) }.getOrNull()
    }

    /** Synchronized: every placed widget redraws on its own thread, over one cache. */
    @Synchronized
    fun snapshot(context: Context, now: Long): Snapshot? {
        val (source, range) = load(context)
        val settings = settings(context)
        val en = settings.optString("lang") == "en"
        val todayDay = PatroCalendar.nepalEpochDay(now)
        val date = PatroCalendar.toBS(range, todayDay) ?: return null
        val events = events(source, date.year)
        val event = events?.on(date)
        val weekday = PatroCalendar.weekday(todayDay)
        return Snapshot(
            en = en,
            colors = Colors.of(settings.optString("theme")),
            date = date,
            ad = PatroCalendar.toAD(todayDay),
            monthName = monthName(range, date, en),
            weekday = weekday,
            tithi = event?.tithi,
            festival = event?.festival,
            // A Sunday off (day_off) is red too, but it is not the "next holiday".
            red = weekday == 6 || event?.dayOff == true || PatroCalendar.isPublicHoliday(event, events, weekday),
            next = nextHoliday(source, range, todayDay, en),
            sun = sun(settings, todayDay),
        )
    }

    /** settings.json's "sun": {"city", "lat", "lon"}, written by the app; Kathmandu without it. */
    private fun sun(settings: JSONObject, day: Long): SunTimes.Times {
        val place = settings.optJSONObject("sun")
        val lat = place?.optDouble("lat")?.takeIf { it in 26.0..31.0 } ?: SunTimes.KATHMANDU_LAT
        val lon = place?.optDouble("lon")?.takeIf { it in 80.0..89.0 } ?: SunTimes.KATHMANDU_LON
        return SunTimes.on(day, lat, lon)
    }

    private fun monthName(range: PatroCalendar.Range, date: BSDate, en: Boolean): String =
        (if (en) range.namesEn else range.namesNe)[date.month - 1]

    /** The first public holiday from today on, within the festival data; null past its end. */
    private fun nextHoliday(source: Source, range: PatroCalendar.Range, from: Long, en: Boolean): NextHoliday? {
        for (offset in 0..400) {
            val day = from + offset
            val date = PatroCalendar.toBS(range, day) ?: return null
            val events = events(source, date.year) ?: return null
            val event = events.on(date)
            if (PatroCalendar.isPublicHoliday(event, events, PatroCalendar.weekday(day))) {
                return NextHoliday(event!!.festival!!, date, monthName(range, date, en), offset)
            }
        }
        return null
    }
}
