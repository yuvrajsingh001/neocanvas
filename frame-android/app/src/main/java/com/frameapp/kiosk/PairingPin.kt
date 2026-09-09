package com.frameapp.kiosk

import kotlin.random.Random

/**
 * On-screen 4-digit PIN for local pairing.
 * Refreshes every 10 minutes; rate-limited at 3 attempts per minute.
 */
object PairingPin {
    const val TTL_MS = 10L * 60 * 1000
    private const val MAX_ATTEMPTS_PER_WINDOW = 3
    private const val ATTEMPT_WINDOW_MS = 60_000L

    private val attemptTimes = ArrayDeque<Long>()

    @Synchronized
    fun ensureValid(): String {
        val now = System.currentTimeMillis()
        val existing = Prefs.localPin()
        if (existing.length == 4 && Prefs.localPinExpiry() > now) return existing
        return refresh()
    }

    @Synchronized
    fun refresh(): String {
        val pin = (0..3).map { Random.nextInt(0, 10) }.joinToString("")
        Prefs.setLocalPin(pin, System.currentTimeMillis() + TTL_MS)
        return pin
    }

    fun expiryMs(): Long = Prefs.localPinExpiry()

    fun millisRemaining(): Long = (Prefs.localPinExpiry() - System.currentTimeMillis()).coerceAtLeast(0L)

    /** Returns null if accepted (caller issues token). Otherwise an error code. */
    @Synchronized
    fun validateAttempt(pin: String): PairError? {
        val now = System.currentTimeMillis()
        while (attemptTimes.isNotEmpty() && now - attemptTimes.first() > ATTEMPT_WINDOW_MS) {
            attemptTimes.removeFirst()
        }
        if (attemptTimes.size >= MAX_ATTEMPTS_PER_WINDOW) {
            return PairError.RATE_LIMITED
        }
        attemptTimes.addLast(now)
        val expected = ensureValid()
        if (pin.trim() != expected) return PairError.INVALID_PIN
        // Successful attempt still counts toward rate limit; clear failed streak by keeping it simple.
        return null
    }

    enum class PairError { INVALID_PIN, RATE_LIMITED }
}
