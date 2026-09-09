package com.frameapp.kiosk

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.widget.Button

/**
 * System-wide soft navigation bar for frames whose SystemUI has no nav bar.
 * Performs real Back / Home / Recents via accessibility global actions.
 */
class SoftNavAccessibilityService : AccessibilityService() {
    private var windowManager: WindowManager? = null
    private var bar: View? = null

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        FloatingNavService.stop(this)
        // Boot mute is handled by init frame-mute.sh. Do not kill the OEM stock app here —
        // users may open it on purpose via Open stock app.
        showBar()
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) = Unit

    override fun onInterrupt() = Unit

    override fun onDestroy() {
        hideBar()
        if (instance === this) instance = null
        super.onDestroy()
    }

    private fun showBar() {
        if (bar != null) return
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        val view = LayoutInflater.from(this).inflate(R.layout.soft_nav_bar, null)
        view.findViewById<Button>(R.id.btnSoftBack).setOnClickListener {
            performGlobalAction(GLOBAL_ACTION_BACK)
        }
        view.findViewById<Button>(R.id.btnSoftHome).setOnClickListener {
            // Do NOT GLOBAL_ACTION_HOME — preferred HOME may be Launcher2, which steals the wall.
            val home = Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            runCatching { startActivity(home) }
        }
        view.findViewById<Button>(R.id.btnSoftRecents).setOnClickListener {
            performGlobalAction(GLOBAL_ACTION_RECENTS)
        }

        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP_MR1) {
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_SYSTEM_ALERT
        }
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        )
        params.gravity = Gravity.BOTTOM
        params.height = (48 * resources.displayMetrics.density).toInt()

        try {
            windowManager?.addView(view, params)
            bar = view
        } catch (_: Exception) {
            // Overlay type rejected by OEM — leave service running for future attempts
        }
    }

    private fun hideBar() {
        bar?.let { v ->
            try {
                windowManager?.removeView(v)
            } catch (_: Exception) {
            }
        }
        bar = null
    }

    companion object {
        @Volatile
        var instance: SoftNavAccessibilityService? = null
            private set

        fun isRunning(): Boolean = instance != null

        fun componentName(): String =
            "com.frameapp.kiosk/.SoftNavAccessibilityService"
    }
}
