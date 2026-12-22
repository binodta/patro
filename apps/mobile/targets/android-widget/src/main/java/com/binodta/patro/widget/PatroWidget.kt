package com.binodta.patro.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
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
import com.binodta.patro.widget.PatroCalendar.BSDate

/**
 * Today on the Home screen, as a printed patro: the BS day large, the month,
 * weekday and tithi, and on the wide size the next public holiday. It reads
 * only the bundled data, never the network (.arch/0001 §7).
 */
class PatroWidget : GlanceAppWidget() {
    companion object {
        private val SMALL = DpSize(110.dp, 110.dp)
        private val WIDE = DpSize(250.dp, 110.dp)

        // The printed-patro tokens (design/references.md), each light then dark.
        val PAPER = ColorProvider(Color(0xFFFAFAF8), Color(0xFF16172A))
        val INK = ColorProvider(Color(0xFF22223B), Color(0xFFEDEBE4))
        val MUTED = ColorProvider(Color(0xFF6B6A7A), Color(0xFFA3A1B3))
        val SINDOOR = ColorProvider(Color(0xFFD0201A), Color(0xFFFF5A4E))
    }

    override val sizeMode = SizeMode.Responsive(setOf(SMALL, WIDE))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val today = withContext(Dispatchers.IO) { WidgetData.snapshot(context, System.currentTimeMillis()) }
        provideContent { Content(today) }
    }

    @Composable
    private fun Content(today: WidgetData.Snapshot?) {
        val context = LocalContext.current
        val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
        var root = GlanceModifier.fillMaxSize().appWidgetBackground().background(PAPER).cornerRadius(20.dp).padding(16.dp)
        if (open != null) root = root.clickable(actionStartActivity(open))
        if (today == null) {
            Column(root, verticalAlignment = Alignment.CenterVertically) {
                Text("पात्रो", style = TextStyle(color = SINDOOR, fontSize = 20.sp, fontWeight = FontWeight.Bold))
            }
            return
        }
        val wide = LocalSize.current.width >= WIDE.width
        Row(root, verticalAlignment = Alignment.CenterVertically) {
            Day(today)
            if (wide && today.next != null) {
                Spacer(GlanceModifier.width(16.dp))
                Next(today.next, GlanceModifier.defaultWeight())
            }
        }
    }

    @Composable
    private fun Day(today: WidgetData.Snapshot) {
        val context = LocalContext.current
        Column(GlanceModifier.fillMaxHeight()) {
            Text(
                "${today.monthName} ${PatroCalendar.nepaliDigits(today.date.year)}",
                style = TextStyle(color = INK, fontSize = 15.sp, fontWeight = FontWeight.Bold),
                maxLines = 1,
            )
            Image(
                provider = ImageProvider(Numeral.render(context, PatroCalendar.nepaliDigits(today.date.day))),
                contentDescription = "${today.monthName} ${PatroCalendar.nepaliDigits(today.date.day)}",
                modifier = GlanceModifier.height(64.dp),
                colorFilter = ColorFilter.tint(if (today.red) SINDOOR else INK),
            )
            Spacer(GlanceModifier.defaultWeight())
            Text(PatroCalendar.WEEKDAYS_NE[today.weekday], style = TextStyle(color = MUTED, fontSize = 13.sp), maxLines = 1)
            if (today.tithi != null) {
                Text(today.tithi, style = TextStyle(color = INK, fontSize = 13.sp), maxLines = 1)
            }
        }
    }

    @Composable
    private fun Next(next: WidgetData.NextHoliday, modifier: GlanceModifier) {
        val digits = PatroCalendar::nepaliDigits
        val whenText = when (next.inDays) {
            0 -> "आज"
            1 -> "भोलि"
            else -> "${digits(next.inDays)} दिनमा"
        }
        Column(modifier.fillMaxHeight()) {
            Text("अर्को सार्वजनिक बिदा", style = TextStyle(color = MUTED, fontSize = 13.sp), maxLines = 1)
            Spacer(GlanceModifier.height(4.dp))
            Text(next.name, style = TextStyle(color = SINDOOR, fontSize = 15.sp, fontWeight = FontWeight.Bold), maxLines = 2)
            Spacer(GlanceModifier.defaultWeight())
            Text(whenText, style = TextStyle(color = INK, fontSize = 15.sp, fontWeight = FontWeight.Bold), maxLines = 1)
            Text("${next.monthName} ${digits(next.date.day)}", style = TextStyle(color = MUTED, fontSize = 13.sp), maxLines = 1)
        }
    }
}

/** The hero numeral in Eczar ExtraBold, drawn white so Glance can tint it for light and dark. */
private object Numeral {
    private var typeface: Typeface? = null

    fun render(context: Context, text: String): Bitmap {
        val face = typeface ?: Typeface.createFromAsset(context.assets, "patro/PatroDisplay.ttf").also { typeface = it }
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.typeface = face
            color = android.graphics.Color.WHITE
            textSize = 64f * context.resources.displayMetrics.density
        }
        val bounds = Rect()
        paint.getTextBounds(text, 0, text.length, bounds)
        val bitmap = Bitmap.createBitmap(bounds.width().coerceAtLeast(1), bounds.height().coerceAtLeast(1), Bitmap.Config.ARGB_8888)
        Canvas(bitmap).drawText(text, -bounds.left.toFloat(), -bounds.top.toFloat(), paint)
        return bitmap
    }
}

/** What the widget shows, read from the bundled data in assets/patro. */
object WidgetData {
    data class Snapshot(
        val date: BSDate,
        val monthName: String,
        val weekday: Int,
        val tithi: String?,
        val red: Boolean,
        val next: NextHoliday?,
    )

    data class NextHoliday(val name: String, val date: BSDate, val monthName: String, val inDays: Int)

    private var range: PatroCalendar.Range? = null
    private val events = HashMap<Int, PatroCalendar.Events?>()

    private fun range(context: Context): PatroCalendar.Range =
        range ?: PatroCalendar.parseRange(context.assets.open("patro/range.json").bufferedReader().readText()).also { range = it }

    private fun events(context: Context, year: Int): PatroCalendar.Events? = events.getOrPut(year) {
        runCatching { PatroCalendar.parseEvents(context.assets.open("patro/events/$year.json").bufferedReader().readText()) }.getOrNull()
    }

    fun snapshot(context: Context, now: Long): Snapshot? {
        val range = range(context)
        val todayDay = PatroCalendar.nepalEpochDay(now)
        val date = PatroCalendar.toBS(range, todayDay) ?: return null
        val events = events(context, date.year)
        val event = events?.on(date)
        val weekday = PatroCalendar.weekday(todayDay)
        return Snapshot(
            date = date,
            monthName = range.namesNe[date.month - 1],
            weekday = weekday,
            tithi = event?.tithi,
            red = weekday == 6 || PatroCalendar.isPublicHoliday(event, events, weekday),
            next = nextHoliday(context, range, todayDay),
        )
    }

    /** The first public holiday from today on, within the festival data; null past its end. */
    private fun nextHoliday(context: Context, range: PatroCalendar.Range, from: Long): NextHoliday? {
        for (offset in 0..400) {
            val day = from + offset
            val date = PatroCalendar.toBS(range, day) ?: return null
            val events = events(context, date.year) ?: return null
            val event = events.on(date)
            if (PatroCalendar.isPublicHoliday(event, events, PatroCalendar.weekday(day))) {
                return NextHoliday(event!!.festival!!, date, range.namesNe[date.month - 1], offset)
            }
        }
        return null
    }
}
