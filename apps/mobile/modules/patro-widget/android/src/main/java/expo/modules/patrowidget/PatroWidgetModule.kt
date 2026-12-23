package expo.modules.patrowidget

import android.content.ComponentName
import android.content.Intent
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Lets the app tell the Home screen widget to redraw, after the reader
 * switches language or theme or a data update lands (.arch/0004). The widget lives in
 * the app's own package (targets/android-widget), so this sends an explicit
 * broadcast to its receiver rather than linking to its classes.
 */
class PatroWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PatroWidget")

    Function("reload") {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val intent = Intent(ACTION_RELOAD).setComponent(ComponentName(context.packageName, RECEIVER))
      context.sendBroadcast(intent)
    }
  }

  companion object {
    const val ACTION_RELOAD = "com.binodta.patro.widget.RELOAD"
    const val RECEIVER = "com.binodta.patro.widget.PatroWidgetReceiver"
  }
}
