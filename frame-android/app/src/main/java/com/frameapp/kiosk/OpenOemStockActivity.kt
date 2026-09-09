package com.frameapp.kiosk

import android.app.Activity
import android.content.ComponentName
import android.content.Intent
import android.os.Bundle
import android.widget.Toast

/**
 * Opens the OEM stock frame app on demand. Boot still mutes it so splash does not return on reboot.
 */
class OpenOemStockActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val pkg = OemStockMute.OEM_STOCK_PACKAGE

        Thread {
            runCatching {
                fun su(vararg args: String) {
                    val p = Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", *args))
                    p.waitFor()
                }

                su("pm", "unhide", pkg)
                su("pm", "enable", pkg)
                su("pm", "enable", "$pkg/.ui.activities.AWaitForDeferredInitCompleted")
                su("pm", "enable", "$pkg/net.frameo.frame.ui.activities.AWaitForDeferredInitCompleted")
            }

            runOnUiThread {
                if (isFinishing || isDestroyed) return@runOnUiThread

                var launched = false
                val pm = packageManager
                val launchIntent = pm.getLaunchIntentForPackage(pkg)?.apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
                }

                if (launchIntent != null) {
                    runCatching {
                        startActivity(launchIntent)
                        launched = true
                    }
                }

                if (!launched) {
                    val explicitIntent = Intent(Intent.ACTION_MAIN).apply {
                        addCategory(Intent.CATEGORY_LAUNCHER)
                        component = ComponentName(pkg, "$pkg.ui.activities.AWaitForDeferredInitCompleted")
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
                    }
                    runCatching {
                        startActivity(explicitIntent)
                        launched = true
                    }
                }

                if (!launched) {
                    Thread {
                        runCatching {
                            Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", "am", "start", "-n", "$pkg/.ui.activities.AWaitForDeferredInitCompleted")).waitFor()
                        }
                    }.start()
                }

                finish()
            }
        }.start()
    }
}
