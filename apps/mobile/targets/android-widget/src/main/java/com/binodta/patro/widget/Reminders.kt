package com.binodta.patro.widget

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject
import java.io.File

/**
 * Reminders for the reader's own events (.arch/0024): at 8 in the morning,
 * Nepal time, the day before each event the reader asked to be reminded of,
 * one notification per event. The app writes patro/events.json and sends
 * RELOAD; the widget's receiver then sets one alarm for the next 08:00 when
 * any reminder is due later, and posts what is due when it fires. Made on the
 * phone; no network.
 */
object Reminders {
    const val ACTION_REMINDER = "com.binodta.patro.widget.REMINDER"
    private const val CHANNEL = "reminders"
    /** Notification ids from here up: one per event, so each can be swiped away alone. */
    private const val FIRST_ID = 1000
    private const val NEPAL_OFFSET_MS = (5 * 60 + 45) * 60_000L
    private const val DAY_MS = 86_400_000L
    /** 08:00 in Nepal, as ms after Nepal midnight. */
    private const val AT_MS = 8 * 3_600_000L

    private data class Due(val uid: String, val title: String, val start: Long, val time: String?)

    /** The events with a reminder that start on or after [fromDay] (Nepal day numbers since 1970). */
    private fun due(context: Context, fromDay: Long): List<Due> = runCatching {
        val root = JSONObject(File(context.filesDir, "patro/events.json").readText())
        val list = root.optJSONArray("events") ?: return emptyList()
        (0 until list.length()).mapNotNull { i ->
            val e = list.optJSONObject(i) ?: return@mapNotNull null
            if (!e.optBoolean("remind", false)) return@mapNotNull null
            val start = runCatching { PatroCalendar.epochDay(e.getString("start")) }.getOrNull() ?: return@mapNotNull null
            if (start < fromDay) null else Due(e.optString("uid"), e.optString("title"), start, e.optString("time").ifEmpty { null })
        }
    }.getOrDefault(emptyList())

    private fun alarms(context: Context) = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    private fun intent(context: Context): PendingIntent = PendingIntent.getBroadcast(
        context,
        2,
        Intent(context, PatroWidgetReceiver::class.java).setAction(ACTION_REMINDER),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    /** Nepal's 08:00 on a Nepal day, as an instant. */
    private fun eightAM(day: Long): Long = day * DAY_MS - NEPAL_OFFSET_MS + AT_MS

    /** Sets the one alarm for the next morning that has a reminder, or none. */
    fun schedule(context: Context, now: Long = System.currentTimeMillis()) {
        val today = PatroCalendar.nepalEpochDay(now)
        // The reminder for an event is the morning of the day before it.
        val next = due(context, today + 1).map { it.start - 1 }.filter { eightAM(it) > now }.minOrNull()
        val manager = alarms(context)
        if (next == null) {
            manager.cancel(intent(context))
            return
        }
        // Inexact is enough for a morning note, and needs no exact-alarm permission.
        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, eightAM(next), intent(context))
    }

    /** Posts the reminders for tomorrow's events, then sets the next alarm. */
    fun fire(context: Context, now: Long = System.currentTimeMillis()) {
        val tomorrow = PatroCalendar.nepalEpochDay(now) + 1
        val manager = NotificationManagerCompat.from(context)
        if (manager.areNotificationsEnabled()) {
            val en = runCatching {
                JSONObject(File(context.filesDir, "patro/settings.json").readText()).optString("lang") == "en"
            }.getOrDefault(false)
            channel(context, en)
            for (e in due(context, tomorrow).filter { it.start == tomorrow }) {
                val text = if (en) "Tomorrow${e.time?.let { " at $it" } ?: ""}" else "भोलि${e.time?.let { " $it बजे" } ?: ""}"
                val builder = NotificationCompat.Builder(context, CHANNEL)
                    .setSmallIcon(context.applicationInfo.icon)
                    .setContentTitle(e.title)
                    .setContentText(text)
                    .setAutoCancel(true)
                    .setLocalOnly(true)
                    .setCategory(NotificationCompat.CATEGORY_REMINDER)
                context.packageManager.getLaunchIntentForPackage(context.packageName)?.let { open ->
                    builder.setContentIntent(PendingIntent.getActivity(context, 3, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
                }
                runCatching { manager.notify(FIRST_ID + (e.uid.hashCode() and 0xffff), builder.build()) }
            }
        }
        schedule(context, now + 60_000)
    }

    private fun channel(context: Context, en: Boolean) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val name = if (en) "Event reminders" else "कार्यक्रमको सम्झना"
        val channel = NotificationChannel(CHANNEL, name, NotificationManager.IMPORTANCE_DEFAULT)
        context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
}
