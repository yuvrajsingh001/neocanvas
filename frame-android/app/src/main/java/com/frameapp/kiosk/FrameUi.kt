package com.frameapp.kiosk

import android.app.Activity
import android.content.res.Configuration
import android.view.View
import android.view.WindowManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

object FrameUi {
    fun enterImmersive(activity: Activity, root: View) {
        WindowCompat.setDecorFitsSystemWindows(activity.window, false)
        WindowInsetsControllerCompat(activity.window, root).let { c ->
            c.hide(WindowInsetsCompat.Type.systemBars())
            c.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }
        if (!SleepSchedule.shouldSleepNow()) {
            activity.window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    /** Re-apply fullscreen after orientation changes (configChanges keeps the activity). */
    fun onOrientationChanged(activity: Activity, root: View) {
        enterImmersive(activity, root)
        applyBrightness(activity, Prefs.brightness())
    }

    fun applyBrightness(activity: Activity, percent: Int) {
        val lp = activity.window.attributes
        // 0 = as dim as the window API allows; -1 would defer to system.
        lp.screenBrightness = (percent.coerceIn(0, 100) / 100f)
        activity.window.attributes = lp
    }
}
