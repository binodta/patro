package com.binodta.patro.widget

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.graphics.drawable.IconCompat
import org.json.JSONObject
import java.io.File

/**
 * Today in the phone's notification bar (.arch/0015), when the reader turns it
 * on in the app (settings.json's "notification"): the BS day's numeral as the
 * status-bar icon, and in the shade the BS date over the AD date, the tithi and
 * any festival. It is silent, and it is redrawn with the widget: at each Nepal
 * midnight, on a clock or time-zone change, after a reboot or an app update,
 * and when the app changes a setting or the data (PatroWidgetReceiver).
 *
 * It is sticky: posted as ongoing, which up to Android 13 cannot be swiped
 * away. From Android 14 Android lets the reader swipe away any notification,
 * so a swiped one is posted again at once (its delete intent); the app's
 * switch is the way to turn it off. No network, no foreground service, no
 * data leaves the phone.
 */
object DateNotification {
    private const val CHANNEL = "today"
    private const val ID = 1

    /** Whether the reader turned it on in the app. */
    fun enabled(context: Context): Boolean = runCatching {
        JSONObject(File(context.filesDir, "patro/settings.json").readText()).optBoolean("notification", false)
    }.getOrDefault(false)

    /** Posts today's, or takes it away when it is off or the phone does not allow notifications. */
    fun update(context: Context) {
        val manager = NotificationManagerCompat.from(context)
        if (!enabled(context) || !manager.areNotificationsEnabled()) {
            manager.cancel(ID)
            return
        }
        val today = WidgetData.snapshot(context, System.currentTimeMillis())
        if (today == null) {
            manager.cancel(ID)
            return
        }
        channel(context, today.en)
        val digits = digitsFor(today.en)
        val day = digits(today.date.day)
        val title = "${today.monthName} $day, ${digits(today.date.year)}, ${weekdayName(today)}"
        val text = listOfNotNull(adText(today, withYear = true), today.tithi, today.festival).joinToString(" · ")
        val builder = NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(IconCompat.createWithBitmap(icon(context, day, 24, android.graphics.Color.WHITE)))
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setLocalOnly(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        val again = Intent(context, PatroWidgetReceiver::class.java).setAction(PatroWidgetReceiver.ACTION_NOTIFICATION_DISMISSED)
        builder.setDeleteIntent(PendingIntent.getBroadcast(context, 1, again, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { open ->
            builder.setContentIntent(PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        }
        // areNotificationsEnabled above is the permission check; a revoke in between only drops this one.
        runCatching { manager.notify(ID, builder.build()) }
    }

    /** Low importance: in the status bar and the shade, never a sound or a pop-up. Renamed with the language. */
    private fun channel(context: Context, en: Boolean) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val name = if (en) "Today's date" else "आजको मिति"
        val channel = NotificationChannel(CHANNEL, name, NotificationManager.IMPORTANCE_LOW).apply {
            setShowBadge(false)
            enableVibration(false)
            setSound(null, null)
        }
        context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    /**
     * The status-bar icon: the day's numeral in Eczar, filling a square of
     * [dp]. The system draws only its alpha, in the bar's own colour. Samsung's
     * shade shows the app's own icon beside the text instead, whatever an app
     * sets; a large icon only goes on the right, so there is none.
     */
    private fun icon(context: Context, day: String, dp: Int, colour: Int): Bitmap {
        val side = (dp * context.resources.displayMetrics.density).toInt()
        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = Numeral.typeface(context)
            color = colour
            textSize = side.toFloat()
        }
        val bounds = Rect()
        paint.getTextBounds(day, 0, day.length, bounds)
        val scale = minOf(side / bounds.width().coerceAtLeast(1).toFloat(), side / bounds.height().coerceAtLeast(1).toFloat())
        val bitmap = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888)
        Canvas(bitmap).apply {
            translate(side / 2f, side / 2f)
            scale(scale, scale)
            drawText(day, -bounds.exactCenterX(), -bounds.exactCenterY(), paint)
        }
        return bitmap
    }
}
