package com.binodta.patro.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.updateAll
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/**
 * Keeps the widget, and the notification-bar date when the reader turned it on
 * (DateNotification), on the Nepal day (.arch/0001 §7): an alarm at each Nepal
 * midnight (18:15 UTC) redraws it, as do a clock or time-zone change and a
 * reboot, and so does the app after a language switch or a data update
 * (ACTION_RELOAD). The alarm is exact up to Android 12L and may run late from
 * 13 on (.arch/0012); the 30-minute updatePeriodMillis in
 * patro_widget_info.xml is the safety net. No network, ever.
 *
 * Each entry of the phone's widget list needs its own receiver. This one is the
 * 2x2 entry, and it alone hears the alarm and the broadcasts above, for all of
 * them: updateAll redraws every PatroWidget, whichever receiver placed it.
 */
open class PatroWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = PatroWidget()

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        super.onUpdate(context, appWidgetManager, appWidgetIds)
        scheduleMidnight(context)
    }

    override fun onDisabled(context: Context) {
        super.onDisabled(context)
        if (!needsMidnight(context)) alarms(context).cancel(midnightIntent(context))
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        when (intent.action) {
            ACTION_MIDNIGHT,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED,
            ACTION_RELOAD,
            ACTION_NOTIFICATION_DISMISSED,
            Reminders.ACTION_REMINDER,
            -> {
                val widgets = hasWidgets(context)
                val pending = goAsync()
                CoroutineScope(Dispatchers.Default).launch {
                    try {
                        // The reader's event reminders (.arch/0024): post what is due, or set the next alarm.
                        if (intent.action == Reminders.ACTION_REMINDER) runCatching { Reminders.fire(context) }
                        else runCatching { Reminders.schedule(context) }
                        // Posts it, or takes it away after the reader turned it off.
                        runCatching { DateNotification.update(context) }
                        if (widgets && intent.action != ACTION_NOTIFICATION_DISMISSED && intent.action != Reminders.ACTION_REMINDER) glanceAppWidget.updateAll(context)
                    } finally {
                        if (widgets || DateNotification.enabled(context)) scheduleMidnight(context)
                        else alarms(context).cancel(midnightIntent(context))
                        pending.finish()
                    }
                }
            }
        }
    }

    companion object {
        const val ACTION_MIDNIGHT = "com.binodta.patro.widget.NEPAL_MIDNIGHT"

        /** Sent by the app (modules/patro-widget) after a language, theme or notification switch, or a data update. */
        const val ACTION_RELOAD = "com.binodta.patro.widget.RELOAD"

        /** The reader swiped the notification-bar date away (Android 14+): it is posted again (DateNotification). */
        const val ACTION_NOTIFICATION_DISMISSED = "com.binodta.patro.widget.NOTIFICATION_DISMISSED"

        private fun alarms(context: Context) = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        private val RECEIVERS =
            listOf(PatroWidgetReceiver::class.java, PatroStripWidgetReceiver::class.java, PatroWideWidgetReceiver::class.java)

        private fun hasWidgets(context: Context): Boolean = RECEIVERS.any {
            AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, it)).isNotEmpty()
        }

        private fun needsMidnight(context: Context): Boolean = hasWidgets(context) || DateNotification.enabled(context)

        private fun midnightIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
            context,
            0,
            Intent(context, PatroWidgetReceiver::class.java).setAction(ACTION_MIDNIGHT),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        /** One alarm at the next Nepal midnight, a second after it so the new day has begun. */
        fun scheduleMidnight(context: Context) {
            val at = PatroCalendar.nextNepalMidnight(System.currentTimeMillis()) + 1_000
            val manager = alarms(context)
            val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager.canScheduleExactAlarms()
            if (exact) {
                manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, midnightIntent(context))
            } else {
                // Android 13 and later: the system may run it late, more so while the phone sleeps.
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, midnightIntent(context))
            }
        }
    }
}

/** The 4x1 entry: one line. */
class PatroStripWidgetReceiver : PatroWidgetReceiver()

/** The 4x2 entry: today and the next public holiday. */
class PatroWideWidgetReceiver : PatroWidgetReceiver()
