package com.frameapp.kiosk

import android.content.Context
import java.util.concurrent.Executors

/**
 * Keep the OEM stock frame app from hijacking boot. Never call ctl.stop bootanim —
 * Android stops bootanim when the system is ready; killing it early causes a black gap.
 *
 * Do NOT launch any HOME from here — preferred HOME is stock Launcher2;
 * boot-watchdog / frame-mute own the post-boot launcher handoff.
 */
object OemStockMute {
    /** Technical package id for the previous system photo-frame app. */
    const val OEM_STOCK_PACKAGE = "net.frameo.frame"

    private val io = Executors.newSingleThreadExecutor()

    private val components = arrayOf(
        "$OEM_STOCK_PACKAGE/.core.BootCompleteReceiver",
        "$OEM_STOCK_PACKAGE/.ui.activities.AWaitForDeferredInitCompleted",
        "$OEM_STOCK_PACKAGE/com.instacart.library.truetime.BootCompletedBroadcastReceiver",
    )

    /** After BOOT_COMPLETED: mute OEM only — leave preferred HOME alone. */
    fun onBootCompleted(context: Context) {
        io.execute { muteOemBlocking() }
    }

    /** Package update while running — mute only, do not relaunch HOME. */
    fun onPackageReplaced(context: Context) {
        io.execute { muteOemBlocking() }
    }

    private fun muteOemBlocking() {
        su("mount", "-o", "bind", "/data/local/bootanimation.zip", "/system/media/bootanimation.zip")
        su("pm", "hide", OEM_STOCK_PACKAGE)
        su("pm", "disable-user", "--user", "0", OEM_STOCK_PACKAGE)
        for (comp in components) {
            su("pm", "disable", comp)
        }
        su("settings", "put", "secure", "lockscreen.disabled", "1")
        runCatching {
            Runtime.getRuntime().exec(arrayOf("am", "force-stop", OEM_STOCK_PACKAGE)).waitFor()
        }
    }

    private fun su(vararg args: String) {
        runCatching {
            Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", *args)).waitFor()
        }
    }
}
