package com.frameapp.kiosk

import android.content.Context
import android.content.SharedPreferences
import java.util.UUID

object Prefs {
    private const val NAME = "frame_prefs"
    private lateinit var sp: SharedPreferences

    fun init(context: Context) {
        sp = context.applicationContext.getSharedPreferences(NAME, Context.MODE_PRIVATE)
        if (deviceId().isBlank()) {
            sp.edit().putString(KEY_DEVICE_ID, "frm_" + UUID.randomUUID().toString().replace("-", "").take(16)).apply()
        }
        // One-time: strip lab IP defaults on builds that ship without cloud sync.
        if (!BuildConfig.CLOUD_SYNC_ENABLED && !sp.contains(KEY_API_BASE_MIGRATED)) {
            val current = sp.getString(KEY_API_BASE, null)
            if (current != null && current.contains("192.168.1.104")) {
                sp.edit().remove(KEY_API_BASE).apply()
            }
            sp.edit().putBoolean(KEY_API_BASE_MIGRATED, true).apply()
        }
        if (!sp.contains(KEY_CLOUD_SYNC)) {
            sp.edit().putBoolean(KEY_CLOUD_SYNC, BuildConfig.CLOUD_SYNC_ENABLED).apply()
        }
        // Soft-launch: local Wi‑Fi is source of truth. Old debug builds left
        // cloud_sync_enabled=true, which pulled an empty lab manifest and wiped media.
        if (!sp.getBoolean(KEY_LOCAL_FIRST_V1, false)) {
            sp.edit()
                .putBoolean(KEY_CLOUD_SYNC, false)
                .putBoolean(KEY_LOCAL_FIRST_V1, true)
                .apply()
        }
    }

    private const val KEY_DEVICE_ID = "device_id"
    private const val KEY_API_BASE = "api_base"
    private const val KEY_API_BASE_MIGRATED = "api_base_migrated_v1"
    private const val KEY_INTERVAL = "interval_sec"
    private const val KEY_SLEEP_START = "sleep_start"
    private const val KEY_WAKE = "wake_hour"
    private const val KEY_SLEEP_ENABLED = "sleep_enabled"
    private const val KEY_SLEEP_IDLE_SEC = "sleep_idle_sec"
    private const val KEY_FRIEND_CODE = "friend_code"
    private const val KEY_FRIEND_EXPIRY = "friend_expiry"
    private const val KEY_PAIRED_TOKEN = "paired_token"
    private const val KEY_FRAME_NAME = "frame_name"
    private const val KEY_FRAME_LOCATION = "frame_location"
    private const val KEY_LANGUAGE = "language"
    private const val KEY_ONBOARDING_DONE = "onboarding_done"
    private const val KEY_BRIGHTNESS = "brightness"
    private const val KEY_SHOW_CLOCK = "show_clock"
    private const val KEY_SHOW_CAPTION = "show_caption"
    private const val KEY_DISPLAY_TEXT_SIZE = "display_text_size"
    private const val KEY_IMAGE_SCALE = "image_scale"
    private const val KEY_AUTOPLAY = "autoplay"
    private const val KEY_VOICE = "voice_enabled"
    private const val KEY_WEATHER_CITY = "weather_city"
    private const val KEY_SHOW_WEATHER = "show_weather"
    private const val KEY_HIDDEN_PHOTOS = "hidden_photos"
    private const val KEY_TIMEZONE_ID = "timezone_id"
    private const val KEY_TIME_FORMAT_24 = "time_format_24"
    private const val KEY_LOCAL_PIN = "local_pin"
    private const val KEY_LOCAL_PIN_EXPIRY = "local_pin_expiry"
    private const val KEY_COMPANIONS_JSON = "companions_json"
    private const val KEY_CLOUD_SYNC = "cloud_sync_enabled"
    private const val KEY_LOCAL_FIRST_V1 = "local_first_v1"
    private const val KEY_DISPLAY_FILTER = "display_filter"
    private const val KEY_OTA_MANIFEST = "ota_manifest_url"
    private const val KEY_LOCAL_HTTP_PORT = "local_http_port"
    private const val KEY_DISPLAY_MODE = "display_mode"
    private const val KEY_PINNED_MEDIA_ID = "pinned_media_id"

    fun deviceId(): String = sp.getString(KEY_DEVICE_ID, "") ?: ""

    /** Cloud relay base URL. Empty when local-only (store / free tier default). */
    fun apiBaseUrl(): String {
        val stored = sp.getString(KEY_API_BASE, null)
        if (stored != null) return stored.trimEnd('/')
        return BuildConfig.DEFAULT_API_BASE.trimEnd('/')
    }
    fun setApiBaseUrl(v: String) = sp.edit().putString(KEY_API_BASE, v.trim().trimEnd('/')).apply()

    /** When true, friend-code registration + cloud poll remain active (dogfood). */
    fun cloudSyncEnabled(): Boolean = sp.getBoolean(KEY_CLOUD_SYNC, BuildConfig.CLOUD_SYNC_ENABLED)
    fun setCloudSyncEnabled(v: Boolean) = sp.edit().putBoolean(KEY_CLOUD_SYNC, v).apply()

    fun localPin(): String = sp.getString(KEY_LOCAL_PIN, "") ?: ""
    fun localPinExpiry(): Long = sp.getLong(KEY_LOCAL_PIN_EXPIRY, 0L)
    fun setLocalPin(pin: String, expiryMs: Long) {
        sp.edit().putString(KEY_LOCAL_PIN, pin).putLong(KEY_LOCAL_PIN_EXPIRY, expiryMs).apply()
    }

    fun companionsJson(): String = sp.getString(KEY_COMPANIONS_JSON, "[]") ?: "[]"
    fun setCompanionsJson(v: String) = sp.edit().putString(KEY_COMPANIONS_JSON, v).apply()

    fun displayFilter(): String = sp.getString(KEY_DISPLAY_FILTER, DisplayFilter.CLASSIC.id) ?: DisplayFilter.CLASSIC.id
    fun setDisplayFilter(v: String) = sp.edit().putString(KEY_DISPLAY_FILTER, DisplayFilter.fromId(v).id).apply()

    fun otaManifestUrl(): String {
        val stored = sp.getString(KEY_OTA_MANIFEST, null)
        if (!stored.isNullOrBlank()) return stored.trim()
        return BuildConfig.OTA_MANIFEST_URL.trim()
    }
    fun setOtaManifestUrl(v: String) = sp.edit().putString(KEY_OTA_MANIFEST, v.trim()).apply()

    fun localHttpPort(): Int = sp.getInt(KEY_LOCAL_HTTP_PORT, LocalServerService.DEFAULT_PORT)
    fun setLocalHttpPort(v: Int) = sp.edit().putInt(KEY_LOCAL_HTTP_PORT, v.coerceIn(1024, 65535)).apply()

    /** Extra host suffixes allowed for /download-url (comma-separated). */
    fun downloadUrlHostAllowlist(): List<String> {
        return BuildConfig.DOWNLOAD_URL_HOSTS
            .split(',')
            .map { it.trim().lowercase() }
            .filter { it.isNotBlank() }
    }

    fun intervalSeconds(): Int = sp.getInt(KEY_INTERVAL, 12)
    fun setIntervalSeconds(v: Int) = sp.edit().putInt(KEY_INTERVAL, v.coerceIn(3, 300)).apply()

    fun sleepStartHour(): Int = sp.getInt(KEY_SLEEP_START, 23)
    fun setSleepStartHour(v: Int) = sp.edit().putInt(KEY_SLEEP_START, v).apply()

    fun wakeHour(): Int = sp.getInt(KEY_WAKE, 7)
    fun setWakeHour(v: Int) = sp.edit().putInt(KEY_WAKE, v.coerceIn(0, 23)).apply()

    /** When false, the wall stays awake overnight. Default off. */
    fun sleepEnabled(): Boolean = sp.getBoolean(KEY_SLEEP_ENABLED, false)
    fun setSleepEnabled(v: Boolean) = sp.edit().putBoolean(KEY_SLEEP_ENABLED, v).apply()

    /** After a tap-wake during sleep hours, re-sleep after this many seconds of idle. */
    fun sleepIdleSeconds(): Int = sp.getInt(KEY_SLEEP_IDLE_SEC, 60)
    fun setSleepIdleSeconds(v: Int) = sp.edit().putInt(KEY_SLEEP_IDLE_SEC, v.coerceIn(15, 1800)).apply()

    fun friendCode(): String = sp.getString(KEY_FRIEND_CODE, "") ?: ""
    fun friendExpiry(): Long = sp.getLong(KEY_FRIEND_EXPIRY, 0L)
    fun setFriendCode(code: String, expiryMs: Long) {
        sp.edit().putString(KEY_FRIEND_CODE, code).putLong(KEY_FRIEND_EXPIRY, expiryMs).apply()
    }

    fun pairedToken(): String? = sp.getString(KEY_PAIRED_TOKEN, null)
    fun setPairedToken(token: String?) {
        sp.edit().putString(KEY_PAIRED_TOKEN, token).apply()
    }

    fun frameName(): String = sp.getString(KEY_FRAME_NAME, "Canvas") ?: "Canvas"
    fun setFrameName(v: String) = sp.edit().putString(KEY_FRAME_NAME, v.trim().ifBlank { "Canvas" }).apply()

    fun frameLocation(): String = sp.getString(KEY_FRAME_LOCATION, "Living Room") ?: "Living Room"
    fun setFrameLocation(v: String) = sp.edit().putString(KEY_FRAME_LOCATION, v).apply()

    fun language(): String = sp.getString(KEY_LANGUAGE, "English") ?: "English"
    fun setLanguage(v: String) = sp.edit().putString(KEY_LANGUAGE, v).apply()

    fun onboardingDone(): Boolean = sp.getBoolean(KEY_ONBOARDING_DONE, false)
    fun setOnboardingDone(done: Boolean) = sp.edit().putBoolean(KEY_ONBOARDING_DONE, done).apply()

    /** 0–100 display brightness preference (applied best-effort). */
    fun brightness(): Int = sp.getInt(KEY_BRIGHTNESS, 80)
    fun setBrightness(v: Int) = sp.edit().putInt(KEY_BRIGHTNESS, v.coerceIn(10, 100)).apply()

    fun showClock(): Boolean = sp.getBoolean(KEY_SHOW_CLOCK, true)
    fun setShowClock(v: Boolean) = sp.edit().putBoolean(KEY_SHOW_CLOCK, v).apply()

    fun showCaption(): Boolean = sp.getBoolean(KEY_SHOW_CAPTION, false)
    fun setShowCaption(v: Boolean) = sp.edit().putBoolean(KEY_SHOW_CAPTION, v).apply()

    fun displayTextSize(): String = sp.getString(KEY_DISPLAY_TEXT_SIZE, "Medium") ?: "Medium"
    fun setDisplayTextSize(v: String) = sp.edit().putString(KEY_DISPLAY_TEXT_SIZE, v).apply()

    /** "fill" (centerCrop) or "fit" (fitCenter). */
    fun imageScale(): String = sp.getString(KEY_IMAGE_SCALE, "fill") ?: "fill"
    fun setImageScale(v: String) = sp.edit().putString(KEY_IMAGE_SCALE, if (v == "fit") "fit" else "fill").apply()

    fun autoplay(): Boolean = sp.getBoolean(KEY_AUTOPLAY, true)
    fun setAutoplay(v: Boolean) = sp.edit().putBoolean(KEY_AUTOPLAY, v).apply()

    /** Wall mode: focus (one image) or slideshow (rotate library). */
    fun displayMode(): DisplayMode = DisplayMode.fromId(sp.getString(KEY_DISPLAY_MODE, DisplayMode.SLIDESHOW.id))

    fun setDisplayMode(mode: DisplayMode) {
        sp.edit().putString(KEY_DISPLAY_MODE, mode.id).apply()
        MediaEvents.notifyChanged()
    }

    fun pinnedMediaId(): String? = sp.getString(KEY_PINNED_MEDIA_ID, null)?.takeIf { it.isNotBlank() }

    fun setPinnedMediaId(id: String?) {
        sp.edit().putString(KEY_PINNED_MEDIA_ID, id?.takeIf { it.isNotBlank() }).apply()
        MediaEvents.notifyChanged()
    }

    /** Enter Focus on [mediaId]. */
    fun pinMedia(mediaId: String) {
        if (mediaId.isBlank()) return
        sp.edit()
            .putString(KEY_DISPLAY_MODE, DisplayMode.FOCUS.id)
            .putString(KEY_PINNED_MEDIA_ID, mediaId)
            .apply()
        MediaEvents.notifyChanged()
    }

    /** Leave Focus and resume rotating Slideshow. */
    fun unpinToSlideshow() {
        sp.edit().putString(KEY_DISPLAY_MODE, DisplayMode.SLIDESHOW.id).apply()
        MediaEvents.notifyChanged()
    }

    fun voiceEnabled(): Boolean = sp.getBoolean(KEY_VOICE, false)
    fun setVoiceEnabled(v: Boolean) = sp.edit().putBoolean(KEY_VOICE, v).apply()

    /** City / place name used for weather (not the room label). */
    fun weatherCity(): String = sp.getString(KEY_WEATHER_CITY, "") ?: ""
    fun setWeatherCity(v: String) {
        sp.edit().putString(KEY_WEATHER_CITY, v.trim()).apply()
        WeatherClient.invalidate()
    }

    fun showWeather(): Boolean = sp.getBoolean(KEY_SHOW_WEATHER, true)
    fun setShowWeather(v: Boolean) = sp.edit().putBoolean(KEY_SHOW_WEATHER, v).apply()

    fun hiddenPhotoIds(): Set<String> = sp.getStringSet(KEY_HIDDEN_PHOTOS, emptySet()) ?: emptySet()

    fun isPhotoHidden(id: String): Boolean = hiddenPhotoIds().contains(id)

    fun setPhotoHidden(id: String, hidden: Boolean) {
        val current = hiddenPhotoIds().toMutableSet()
        if (hidden) current.add(id) else current.remove(id)
        sp.edit().putStringSet(KEY_HIDDEN_PHOTOS, current).apply()
    }

    fun setPhotosHidden(ids: Collection<String>, hidden: Boolean) {
        val current = hiddenPhotoIds().toMutableSet()
        if (hidden) current.addAll(ids) else current.removeAll(ids.toSet())
        sp.edit().putStringSet(KEY_HIDDEN_PHOTOS, current).apply()
    }

    fun timezoneId(): String = sp.getString(KEY_TIMEZONE_ID, java.util.TimeZone.getDefault().id) ?: "America/New_York"
    fun setTimezoneId(v: String) {
        sp.edit().putString(KEY_TIMEZONE_ID, v).apply()
        runCatching {
            java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone(v))
            val process = Runtime.getRuntime().exec(arrayOf("/system/bin/su", "0", "setprop", "persist.sys.timezone", v))
            process.waitFor()
        }
    }

    fun is24HourFormat(): Boolean = sp.getBoolean(KEY_TIME_FORMAT_24, false)
    fun set24HourFormat(v: Boolean) = sp.edit().putBoolean(KEY_TIME_FORMAT_24, v).apply()

    fun factoryReset() {
        val id = deviceId()
        sp.edit().clear().apply()
        sp.edit()
            .putString(KEY_DEVICE_ID, id)
            .putBoolean(KEY_CLOUD_SYNC, BuildConfig.CLOUD_SYNC_ENABLED)
            .putBoolean(KEY_API_BASE_MIGRATED, true)
            .apply()
    }
}
