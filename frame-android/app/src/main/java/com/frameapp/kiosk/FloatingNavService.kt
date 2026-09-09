package com.frameapp.kiosk

import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.KeyEvent
import android.view.LayoutInflater
import android.view.View
import android.view.WindowManager
import android.widget.Button
import java.util.concurrent.Executors

/**
 * Soft Back / Home / Recents overlay for frames whose firmware has no system navigation bar.
 * Prefers SoftNavAccessibilityService when enabled; otherwise injects keyevents via shell.
 * Requires SYSTEM_ALERT_WINDOW (grant via ADB).
 */
class FloatingNavService : Service() {
    private var windowManager: WindowManager? = null
    private var overlay: View? = null
    private val io = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        if (!canDrawOverlays(this)) {
            android.util.Log.w("FloatingNavService", "Overlay permission not granted; trying anyway on eng build")
        }
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        val view = LayoutInflater.from(this).inflate(R.layout.soft_nav_bar, null)
        view.findViewById<Button>(R.id.btnSoftBack).setOnClickListener {
            performNav(KeyEvent.KEYCODE_BACK, AccessibilityNav.BACK)
        }
        view.findViewById<Button>(R.id.btnSoftHome).setOnClickListener {
            performNav(KeyEvent.KEYCODE_HOME, AccessibilityNav.HOME)
        }
        view.findViewById<Button>(R.id.btnSoftRecents).setOnClickListener {
            performNav(KeyEvent.KEYCODE_APP_SWITCH, AccessibilityNav.RECENTS)
        }

        val overlayTypes = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            listOf(WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY)
        } else {
            @Suppress("DEPRECATION")
            listOf(
                WindowManager.LayoutParams.TYPE_PHONE,
                WindowManager.LayoutParams.TYPE_SYSTEM_ALERT,
                WindowManager.LayoutParams.TYPE_SYSTEM_ERROR,
                WindowManager.LayoutParams.TYPE_TOAST,
            )
        }

        var added = false
        for (t in overlayTypes) {
            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                (48 * resources.displayMetrics.density).toInt(),
                t,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT
            )
            params.gravity = Gravity.BOTTOM
            try {
                windowManager?.addView(view, params)
                overlay = view
                added = true
                android.util.Log.i("FloatingNavService", "Floating nav bar added with window type $t")
                break
            } catch (e: Exception) {
                android.util.Log.w("FloatingNavService", "Failed to add window type $t: ${e.message}")
            }
        }
        if (!added) {
            android.util.Log.e("FloatingNavService", "Could not add floating nav bar with any window type")
            stopSelf()
        }
    }

    private enum class AccessibilityNav { BACK, HOME, RECENTS }

    private fun performNav(keyCode: Int, action: AccessibilityNav) {
        val a11y = SoftNavAccessibilityService.instance
        if (a11y != null) {
            when (action) {
                AccessibilityNav.BACK -> a11y.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_BACK)
                AccessibilityNav.HOME -> {
                    // Prefer neoCanvas MainActivity — system HOME may be Launcher2.
                    val homeIntent = Intent(this, MainActivity::class.java)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    runCatching { startActivity(homeIntent) }
                }
                AccessibilityNav.RECENTS -> a11y.performGlobalAction(android.accessibilityservice.AccessibilityService.GLOBAL_ACTION_RECENTS)
            }
            return
        }
        if (action == AccessibilityNav.HOME) {
            val homeIntent = Intent(this, MainActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            runCatching { startActivity(homeIntent) }
            return
        }
        io.execute {
            try {
                Runtime.getRuntime().exec(arrayOf("input", "keyevent", keyCode.toString())).waitFor()
            } catch (_: Exception) {
                try {
                    Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", "sh", "-c", "input keyevent $keyCode")).waitFor()
                } catch (_: Exception) {
                }
            }
        }
    }

    override fun onDestroy() {
        overlay?.let { v ->
            try {
                windowManager?.removeView(v)
            } catch (_: Exception) {
            }
        }
        overlay = null
        io.shutdownNow()
        super.onDestroy()
    }

    companion object {
        fun canDrawOverlays(context: Context): Boolean {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Settings.canDrawOverlays(context)
            } else {
                true
            }
        }

        fun start(context: Context) {
            if (SoftNavAccessibilityService.isRunning()) return
            val intent = Intent(context, FloatingNavService::class.java)
            context.startService(intent)
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, FloatingNavService::class.java))
        }
    }
}
