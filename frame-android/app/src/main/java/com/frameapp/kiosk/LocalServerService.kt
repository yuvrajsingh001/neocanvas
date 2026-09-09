package com.frameapp.kiosk

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat

/**
 * Foreground service hosting the local HTTP API and advertising `_neocanvas._tcp` via NSD.
 */
class LocalServerService : Service() {
    private var nsdManager: NsdManager? = null
    private var registrationListener: NsdManager.RegistrationListener? = null
    private var registeredName: String? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        ensureChannel()
        startForeground(NOTIFICATION_ID, buildNotification("Starting…"))
        val port = Prefs.localHttpPort()
        runCatching {
            LocalFrameServer.start(port)
            advertiseNsd(port)
            updateNotification("Ready for your phone on this Wi‑Fi")
        }.onFailure {
            Log.e(TAG, "failed to start local server: ${it.message}", it)
            updateNotification("Couldn’t start — check Wi‑Fi and try again")
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                stopSelf()
                return START_NOT_STICKY
            }
            ACTION_RESTART_NSD -> {
                val port = LocalFrameServer.listeningPort.takeIf { it > 0 } ?: Prefs.localHttpPort()
                unregisterNsd()
                advertiseNsd(port)
            }
        }
        return START_STICKY
    }

    override fun onDestroy() {
        unregisterNsd()
        LocalFrameServer.stop()
        super.onDestroy()
    }

    private fun advertiseNsd(port: Int) {
        val manager = getSystemService(Context.NSD_SERVICE) as? NsdManager ?: return
        nsdManager = manager
        val advertisedName = Prefs.frameName().ifBlank { "neoCanvas" }.take(50)
        val info = NsdServiceInfo().apply {
            serviceName = advertisedName
            serviceType = NSD_TYPE
            setPort(port)
        }
        val listener = object : NsdManager.RegistrationListener {
            override fun onServiceRegistered(serviceInfo: NsdServiceInfo) {
                registeredName = serviceInfo.serviceName
                Log.i(TAG, "NSD registered ${serviceInfo.serviceName} $NSD_TYPE:$port")
            }

            override fun onRegistrationFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {
                Log.e(TAG, "NSD registration failed code=$errorCode")
            }

            override fun onServiceUnregistered(serviceInfo: NsdServiceInfo) {
                Log.i(TAG, "NSD unregistered ${serviceInfo.serviceName}")
            }

            override fun onUnregistrationFailed(serviceInfo: NsdServiceInfo, errorCode: Int) {
                Log.w(TAG, "NSD unregistration failed code=$errorCode")
            }
        }
        registrationListener = listener
        runCatching { manager.registerService(info, NsdManager.PROTOCOL_DNS_SD, listener) }
            .onFailure { Log.e(TAG, "NSD register threw: ${it.message}", it) }
    }

    private fun unregisterNsd() {
        val listener = registrationListener ?: return
        runCatching { nsdManager?.unregisterService(listener) }
        registrationListener = null
        registeredName = null
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = getSystemService(NotificationManager::class.java) ?: return
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Local companion",
            NotificationManager.IMPORTANCE_LOW,
        ).apply {
            description = "Keeps neoCanvas ready for your phone on this Wi‑Fi"
            setShowBadge(false)
        }
        nm.createNotificationChannel(channel)
    }

    private fun buildNotification(text: String): Notification {
        val open = PendingIntent.getActivity(
            this,
            0,
            Intent(this, PairingActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or pendingImmutable(),
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("neoCanvas")
            .setContentText(text)
            .setSmallIcon(R.drawable.ic_wifi)
            .setContentIntent(open)
            .setOngoing(true)
            .setSilent(true)
            .build()
    }

    private fun updateNotification(text: String) {
        val nm = getSystemService(NotificationManager::class.java) ?: return
        nm.notify(NOTIFICATION_ID, buildNotification(text))
    }

    private fun pendingImmutable(): Int =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0

    companion object {
        private const val TAG = "LocalServerService"
        const val DEFAULT_PORT = 7410
        const val NSD_TYPE = "_neocanvas._tcp."
        private const val CHANNEL_ID = "neocanvas_local"
        private const val NOTIFICATION_ID = 7410
        const val ACTION_STOP = "com.frameapp.kiosk.LOCAL_SERVER_STOP"
        const val ACTION_RESTART_NSD = "com.frameapp.kiosk.LOCAL_SERVER_RESTART_NSD"

        fun start(context: Context) {
            val intent = Intent(context, LocalServerService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            context.startService(
                Intent(context, LocalServerService::class.java).setAction(ACTION_STOP),
            )
        }

        fun restartNsd(context: Context) {
            context.startService(
                Intent(context, LocalServerService::class.java).setAction(ACTION_RESTART_NSD),
            )
        }
    }
}
