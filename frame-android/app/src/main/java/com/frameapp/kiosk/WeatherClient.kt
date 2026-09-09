package com.frameapp.kiosk

import android.util.Log
import com.google.gson.Gson
import com.google.gson.JsonObject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

data class WeatherSnapshot(
    val label: String,
    val tempC: Int,
    val summary: String,
) {
    fun compact(): String = "$tempC° · $summary"
}

/**
 * Robust Weather Client with multi-source fallback:
 * 1. wttr.in (Plain HTTP - 100% reliable on Android 6 without certificate issues)
 * 2. Open-Meteo direct API
 * 3. Local proxy server (${Prefs.apiBaseUrl()}/api/weather)
 */
object WeatherClient {
    private const val TAG = "WeatherClient"
    private val client = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()
    private val gson = Gson()

    @Volatile private var cached: WeatherSnapshot? = null
    @Volatile private var cachedCity: String = ""
    @Volatile private var cachedAt: Long = 0L

    fun invalidate() {
        cached = null
        cachedCity = ""
        cachedAt = 0L
    }

    suspend fun current(force: Boolean = false): WeatherSnapshot? = withContext(Dispatchers.IO) {
        val city = Prefs.weatherCity().ifBlank {
            val loc = Prefs.frameLocation()
            if (loc.isNotBlank() && loc != "Living Room" && loc != "Bedroom" && loc != "Kitchen") loc else "Sydney"
        }

        val now = System.currentTimeMillis()
        if (!force && cached != null && cachedCity.equals(city, ignoreCase = true) && now - cachedAt < 30 * 60_000L) {
            return@withContext cached
        }

        // Try Method 1: wttr.in JSON format (HTTP - works seamlessly on legacy Android)
        val snap1 = fetchFromWttrIn(city)
        if (snap1 != null) {
            cached = snap1
            cachedCity = city
            cachedAt = now
            return@withContext snap1
        }

        // Try Method 2: Open-Meteo direct
        val snap2 = fetchFromOpenMeteo(city)
        if (snap2 != null) {
            cached = snap2
            cachedCity = city
            cachedAt = now
            return@withContext snap2
        }

        // Try Method 3: Local backend server proxy
        val snap3 = fetchFromLocalProxy(city)
        if (snap3 != null) {
            cached = snap3
            cachedCity = city
            cachedAt = now
            return@withContext snap3
        }

        Log.w(TAG, "All weather sources failed for city: $city")
        null
    }

    private fun fetchFromWttrIn(city: String): WeatherSnapshot? {
        return runCatching {
            val encoded = URLEncoder.encode(city, "UTF-8")
            val url = "http://wttr.in/$encoded?format=j1"
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "curl/7.68.0")
                .get()
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@runCatching null
                val bodyStr = resp.body?.string().orEmpty()
                val json = gson.fromJson(bodyStr, JsonObject::class.java) ?: return@runCatching null
                val current = json.getAsJsonArray("current_condition")?.get(0)?.asJsonObject ?: return@runCatching null
                val tempC = current.get("temp_C")?.asString?.toIntOrNull() ?: return@runCatching null
                val desc = current.getAsJsonArray("weatherDesc")?.get(0)?.asJsonObject?.get("value")?.asString ?: "Clear"
                WeatherSnapshot(label = city, tempC = tempC, summary = desc)
            }
        }.onFailure { Log.d(TAG, "wttr.in fetch failed: ${it.message}") }.getOrNull()
    }

    private fun fetchFromOpenMeteo(city: String): WeatherSnapshot? {
        return runCatching {
            val encoded = URLEncoder.encode(city, "UTF-8")
            val geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=$encoded&count=1&language=en&format=json"
            val geoReq = Request.Builder().url(geoUrl).get().build()
            val (lat, lon, foundName) = client.newCall(geoReq).execute().use { resp ->
                if (!resp.isSuccessful) return@runCatching null
                val json = gson.fromJson(resp.body?.string().orEmpty(), JsonObject::class.java)
                val results = json.getAsJsonArray("results")
                if (results == null || results.size() == 0) return@runCatching null
                val first = results[0].asJsonObject
                Triple(first.get("latitude").asDouble, first.get("longitude").asDouble, first.get("name").asString)
            }

            val weatherUrl = "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&current_weather=true"
            val weatherReq = Request.Builder().url(weatherUrl).get().build()
            client.newCall(weatherReq).execute().use { resp ->
                if (!resp.isSuccessful) return@runCatching null
                val json = gson.fromJson(resp.body?.string().orEmpty(), JsonObject::class.java)
                val current = json.getAsJsonObject("current_weather") ?: return@runCatching null
                val temp = current.get("temperature")?.asDouble?.toInt() ?: return@runCatching null
                val code = current.get("weathercode")?.asInt ?: 0
                val desc = wmoCodeToSummary(code)
                WeatherSnapshot(label = foundName, tempC = temp, summary = desc)
            }
        }.onFailure { Log.d(TAG, "Open-Meteo fetch failed: ${it.message}") }.getOrNull()
    }

    private fun fetchFromLocalProxy(city: String): WeatherSnapshot? {
        return runCatching {
            val encoded = URLEncoder.encode(city, "UTF-8")
            val url = "${Prefs.apiBaseUrl().trimEnd('/')}/api/weather?city=$encoded"
            val req = Request.Builder().url(url).get().build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@runCatching null
                val body = gson.fromJson(resp.body?.string().orEmpty(), WeatherDto::class.java) ?: return@runCatching null
                WeatherSnapshot(
                    label = body.label ?: city,
                    tempC = body.tempC ?: return@runCatching null,
                    summary = body.summary ?: "—",
                )
            }
        }.onFailure { Log.d(TAG, "Local proxy weather fetch failed: ${it.message}") }.getOrNull()
    }

    private fun wmoCodeToSummary(code: Int): String = when (code) {
        0 -> "Clear"
        1, 2 -> "Partly Cloudy"
        3 -> "Overcast"
        45, 48 -> "Fog"
        51, 53, 55 -> "Drizzle"
        61, 63, 65 -> "Rain"
        66, 67 -> "Freezing Rain"
        71, 73, 75 -> "Snow"
        77 -> "Snow Grains"
        80, 81, 82 -> "Rain Showers"
        85, 86 -> "Snow Showers"
        95, 96, 99 -> "Thunderstorm"
        else -> "Clear"
    }

    private data class WeatherDto(
        val label: String? = null,
        val tempC: Int? = null,
        val summary: String? = null,
    )
}
