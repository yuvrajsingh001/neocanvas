package com.frameapp.kiosk

import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import java.security.SecureRandom

data class CompanionDevice(
    val token: String,
    val name: String,
    val pairedAt: Long,
)

object CompanionStore {
    private val gson = Gson()
    private val type = object : TypeToken<MutableList<CompanionDevice>>() {}.type
    private val rng = SecureRandom()

    fun list(): List<CompanionDevice> = load().toList()

    fun count(): Int = load().size

    fun isValidToken(token: String?): Boolean {
        if (token.isNullOrBlank()) return false
        return load().any { it.token == token }
    }

    fun issue(deviceName: String?): CompanionDevice {
        val token = "nct_" + randomHex(24)
        val name = deviceName?.trim().orEmpty().ifBlank { "Companion" }
        val device = CompanionDevice(token = token, name = name, pairedAt = System.currentTimeMillis())
        val next = load()
        next.add(device)
        save(next)
        return device
    }

    fun remove(token: String): Boolean {
        val next = load()
        val removed = next.removeAll { it.token == token }
        if (removed) save(next)
        return removed
    }

    fun removeByIndex(index: Int): Boolean {
        val next = load()
        if (index !in next.indices) return false
        next.removeAt(index)
        save(next)
        return true
    }

    fun clear() = Prefs.setCompanionsJson("[]")

    private fun load(): MutableList<CompanionDevice> {
        val raw = Prefs.companionsJson()
        if (raw.isBlank()) return mutableListOf()
        return runCatching {
            gson.fromJson<MutableList<CompanionDevice>>(raw, type) ?: mutableListOf()
        }.getOrDefault(mutableListOf())
    }

    private fun save(list: List<CompanionDevice>) {
        Prefs.setCompanionsJson(gson.toJson(list))
    }

    private fun randomHex(bytes: Int): String {
        val buf = ByteArray(bytes)
        rng.nextBytes(buf)
        return buf.joinToString("") { "%02x".format(it) }
    }
}
