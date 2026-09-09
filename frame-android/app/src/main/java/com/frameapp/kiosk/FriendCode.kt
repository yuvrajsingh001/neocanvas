package com.frameapp.kiosk

import kotlin.random.Random

object FriendCode {
    private const val ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    private const val TTL_MS = 12L * 60 * 60 * 1000

    fun ensureValid(): String {
        val now = System.currentTimeMillis()
        val existing = Prefs.friendCode()
        if (existing.isNotBlank() && Prefs.friendExpiry() > now) return existing
        return refresh()
    }

    fun refresh(): String {
        val code = (1..6).map { ALPHABET[Random.nextInt(ALPHABET.length)] }.joinToString("")
        Prefs.setFriendCode(code, System.currentTimeMillis() + TTL_MS)
        return code
    }

    fun expiryMs(): Long = Prefs.friendExpiry()
}
