package expo.modules.patrowidget

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.speech.RecognizerIntent
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Lets the app tell the Home screen widget to redraw, after the reader
 * switches language or theme, a data update lands (.arch/0004), or the
 * reader's events change, so the receiver sets the next reminder (.arch/0024).
 * The widget lives in the app's own package (targets/android-widget), so
 * this sends an explicit broadcast to its receiver rather than linking to its
 * classes.
 *
 * It also opens Android's own speech input for "Speak an event" (.arch/0024):
 * the phone's speech app listens and returns the words, so the app needs no
 * microphone permission and never sees the sound.
 */
class PatroWidgetModule : Module() {
  private var listening: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("PatroWidget")

    Function("reload") {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val intent = Intent(ACTION_RELOAD).setComponent(ComponentName(context.packageName, RECEIVER))
      context.sendBroadcast(intent)
    }

    /** The words heard, "" for none, or "unavailable" when the phone has no speech input. */
    AsyncFunction("listen") { lang: String, prompt: String, promise: Promise ->
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang)
        .putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang)
        .putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
        .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
      // A second tap while the first is open answers the first with nothing.
      listening?.resolve("")
      listening = promise
      try {
        activity.startActivityForResult(intent, REQUEST_SPEECH)
      } catch (e: ActivityNotFoundException) {
        listening = null
        promise.resolve("unavailable")
      }
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != REQUEST_SPEECH) return@OnActivityResult
      val promise = listening ?: return@OnActivityResult
      listening = null
      val words = if (payload.resultCode == Activity.RESULT_OK) {
        payload.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
      } else null
      promise.resolve(words ?: "")
    }
  }

  companion object {
    const val ACTION_RELOAD = "com.binodta.patro.widget.RELOAD"
    const val RECEIVER = "com.binodta.patro.widget.PatroWidgetReceiver"
    private const val REQUEST_SPEECH = 4824
  }
}
