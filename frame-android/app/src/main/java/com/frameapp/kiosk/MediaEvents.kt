package com.frameapp.kiosk

import java.util.concurrent.CopyOnWriteArraySet

/** Notifies UI when local media changes (upload / download-url / delete). */
object MediaEvents {
    fun interface Listener {
        fun onMediaChanged()
    }

    private val listeners = CopyOnWriteArraySet<Listener>()

    fun addListener(listener: Listener) {
        listeners.add(listener)
    }

    fun removeListener(listener: Listener) {
        listeners.remove(listener)
    }

    fun notifyChanged() {
        listeners.forEach { runCatching { it.onMediaChanged() } }
    }
}
