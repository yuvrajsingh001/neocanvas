package com.frameapp.kiosk

import android.app.Application

class FrameApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Prefs.init(this)
        MediaStore.init(this)
        PairingPin.ensureValid()
        LocalServerService.start(this)
    }
}
