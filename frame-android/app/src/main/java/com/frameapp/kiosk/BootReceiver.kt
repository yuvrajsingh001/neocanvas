package com.frameapp.kiosk

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        when (intent?.action) {
            Intent.ACTION_BOOT_COMPLETED -> {
                OemStockMute.onBootCompleted(context)
                FloatingNavService.start(context)
                LocalServerService.start(context)
            }
            Intent.ACTION_MY_PACKAGE_REPLACED -> OemStockMute.onPackageReplaced(context)
        }
    }
}
