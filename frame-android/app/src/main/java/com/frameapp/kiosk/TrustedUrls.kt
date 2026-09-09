package com.frameapp.kiosk

import java.net.URI

/**
 * Domain whitelist for POST /download-url — frame only fetches from trusted CDNs.
 */
object TrustedUrls {
    private val hostSuffixes = listOf(
        "fal.ai",
        "fal.media",
        "neocanvas.com",
        "r2.dev",
        "cloudflarestorage.com",
        "github.com",
        "githubusercontent.com",
        "objects.githubusercontent.com",
        "artic.edu",
    )

    fun isAllowed(url: String): Boolean {
        val host = runCatching { URI(url).host?.lowercase() }.getOrNull() ?: return false
        if (host.isBlank()) return false
        // Extra hosts from BuildConfig / prefs (OTA + art CDN)
        val extras = Prefs.downloadUrlHostAllowlist()
        val all = hostSuffixes + extras
        return all.any { suffix ->
            host == suffix || host.endsWith(".$suffix")
        }
    }
}
