package com.frameapp.kiosk

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Optional cloud pull loop (friend-code / Express relay).
 * Free / store builds default to local-only; dogfood can re-enable via Prefs.
 */
object FrameSync {
    private const val TAG = "FrameSync"
    const val INTERVAL_MS = 15_000L

    private val handler = Handler(Looper.getMainLooper())
    private val inFlight = AtomicBoolean(false)
    @Volatile private var lastSyncElapsed = 0L
    @Volatile private var activeOwner: LifecycleOwner? = null
    private var tick: Runnable? = null

    fun start(owner: LifecycleOwner, onAfter: (() -> Unit)? = null) {
        if (!Prefs.cloudSyncEnabled() || Prefs.apiBaseUrl().isBlank()) {
            // Local uploads land directly; still invoke once so UI can refresh.
            activeOwner = owner
            clearTick()
            owner.lifecycleScope.launch {
                onAfter?.invoke()
            }
            return
        }
        activeOwner = owner
        clearTick()
        val runnable = object : Runnable {
            override fun run() {
                if (activeOwner !== owner) return
                owner.lifecycleScope.launch { pullOnce(onAfter) }
                handler.postDelayed(this, INTERVAL_MS)
            }
        }
        tick = runnable
        val since = SystemClock.elapsedRealtime() - lastSyncElapsed
        if (lastSyncElapsed == 0L || since >= INTERVAL_MS) {
            handler.post(runnable)
        } else {
            handler.postDelayed(runnable, INTERVAL_MS - since)
        }
    }

    fun stop(owner: LifecycleOwner) {
        if (activeOwner !== owner) return
        activeOwner = null
        clearTick()
    }

    private fun clearTick() {
        tick?.let { handler.removeCallbacks(it) }
        tick = null
    }

    suspend fun pullOnce(onAfter: (() -> Unit)? = null): Int {
        if (!Prefs.cloudSyncEnabled() || Prefs.apiBaseUrl().isBlank()) {
            onAfter?.invoke()
            return 0
        }
        if (!inFlight.compareAndSet(false, true)) return 0
        return try {
            runCatching { SyncClient.registerFriendCode() }
                .onFailure { Log.w(TAG, "register failed: ${it.message}") }
            val added = runCatching { SyncClient.pullAndApply() }
                .onFailure { Log.e(TAG, "pull failed: ${it.message}", it) }
                .getOrDefault(0)
            lastSyncElapsed = SystemClock.elapsedRealtime()
            Log.i(TAG, "sync ok added=$added media=${MediaStore.list().size} base=${Prefs.apiBaseUrl()}")
            onAfter?.invoke()
            added
        } finally {
            inFlight.set(false)
        }
    }
}
