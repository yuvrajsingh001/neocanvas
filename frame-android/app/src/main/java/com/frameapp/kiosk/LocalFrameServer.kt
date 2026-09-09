package com.frameapp.kiosk

import android.util.Log
import com.google.gson.Gson
import com.google.gson.JsonObject
import com.google.gson.JsonParser
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.content.PartData
import io.ktor.http.content.forEachPart
import io.ktor.http.content.streamProvider
import io.ktor.server.application.ApplicationCall
import io.ktor.server.application.call
import io.ktor.server.cio.CIO
import io.ktor.server.engine.ApplicationEngine
import io.ktor.server.engine.embeddedServer
import io.ktor.server.request.header
import io.ktor.server.request.receiveChannel
import io.ktor.server.request.receiveMultipart
import io.ktor.server.request.receiveText
import io.ktor.server.response.respondBytes
import io.ktor.server.response.respondText
import io.ktor.server.routing.delete
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.put
import io.ktor.server.routing.routing
import io.ktor.utils.io.jvm.javaio.toInputStream
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.UUID
import java.util.concurrent.TimeUnit

/**
 * Local Wi‑Fi HTTP API for companion phones (PIN pair → Bearer nct_ tokens).
 */
object LocalFrameServer {
    private const val TAG = "LocalFrameServer"
    private val gson = Gson()
    private val downloadClient = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(120, TimeUnit.SECONDS)
        .addInterceptor { chain ->
            val req = chain.request()
            val host = req.url.host.lowercase()
            val b = req.newBuilder()
            if (host.endsWith("artic.edu") && req.header("User-Agent").isNullOrBlank()) {
                b.header(
                    "User-Agent",
                    "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
                )
                b.header("Referer", "https://www.artic.edu/")
                b.header("Accept", "image/avif,image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8")
            }
            chain.proceed(b.build())
        }
        .build()

    @Volatile
    private var engine: ApplicationEngine? = null

    @Volatile
    var listeningPort: Int = 0
        private set

    fun start(port: Int): Int {
        stop()
        val server = embeddedServer(CIO, port = port, host = "0.0.0.0") {
            routing {
                get("/info") { handleInfo(call) }
                post("/pair") { handlePair(call) }

                get("/sync") {
                    if (!requireAuth(call)) return@get
                    handleSync(call)
                }
                get("/media/{id}") {
                    if (!requireAuth(call)) return@get
                    handleGetMedia(call)
                }
                post("/upload") {
                    if (!requireAuth(call)) return@post
                    handleUpload(call)
                }
                delete("/media/{id}") {
                    if (!requireAuth(call)) return@delete
                    handleDelete(call)
                }
                post("/download-url") {
                    if (!requireAuth(call)) return@post
                    handleDownloadUrl(call)
                }
                get("/settings") {
                    if (!requireAuth(call)) return@get
                    handleGetSettings(call)
                }
                put("/settings") {
                    if (!requireAuth(call)) return@put
                    handlePutSettings(call)
                }
            }
        }
        server.start(wait = false)
        engine = server
        listeningPort = port
        Log.i(TAG, "listening on 0.0.0.0:$port")
        return port
    }

    fun stop() {
        runCatching { engine?.stop(1000, 2000) }
        engine = null
        listeningPort = 0
    }

    private suspend fun requireAuth(call: ApplicationCall): Boolean {
        val header = call.request.header(HttpHeaders.Authorization).orEmpty()
        val token = when {
            header.startsWith("Bearer ", ignoreCase = true) -> header.substring(7).trim()
            else -> {
                val hdr = call.request.header("X-Frame-Token")?.trim().orEmpty()
                if (hdr.isNotBlank()) hdr
                else call.request.queryParameters["token"]?.trim().orEmpty()
            }
        }
        if (!CompanionStore.isValidToken(token)) {
            call.respondText(
                gson.toJson(mapOf("error" to "unauthorized")),
                ContentType.Application.Json,
                HttpStatusCode.Unauthorized,
            )
            return false
        }
        return true
    }

    private suspend fun handleInfo(call: ApplicationCall) {
        PairingPin.ensureValid()
        call.respondText(
            gson.toJson(
                mapOf(
                    "name" to Prefs.frameName(),
                    "location" to Prefs.frameLocation(),
                    "deviceId" to Prefs.deviceId(),
                    "needsPairing" to true,
                    "companionCount" to CompanionStore.count(),
                    "port" to listeningPort,
                    "localMode" to !Prefs.cloudSyncEnabled(),
                ),
            ),
            ContentType.Application.Json,
        )
    }

    private suspend fun handlePair(call: ApplicationCall) {
        val body = runCatching { JsonParser.parseString(call.receiveText()).asJsonObject }.getOrNull()
        val pin = body?.get("pin")?.asString.orEmpty()
        val deviceName = body?.get("deviceName")?.asString
            ?: body?.get("name")?.asString

        when (val err = PairingPin.validateAttempt(pin)) {
            PairingPin.PairError.RATE_LIMITED -> {
                call.respondText(
                    gson.toJson(mapOf("error" to "rate_limited", "message" to "Too many attempts. Wait a minute.")),
                    ContentType.Application.Json,
                    HttpStatusCode.TooManyRequests,
                )
                return
            }
            PairingPin.PairError.INVALID_PIN -> {
                call.respondText(
                    gson.toJson(mapOf("error" to "invalid_pin")),
                    ContentType.Application.Json,
                    HttpStatusCode.Unauthorized,
                )
                return
            }
            null -> Unit
        }

        val companion = CompanionStore.issue(deviceName)
        call.respondText(
            gson.toJson(
                mapOf(
                    "token" to companion.token,
                    "frameName" to Prefs.frameName(),
                    "deviceId" to Prefs.deviceId(),
                    "companionName" to companion.name,
                ),
            ),
            ContentType.Application.Json,
        )
    }

    private suspend fun handleSync(call: ApplicationCall) {
        val media = MediaStore.list().map { item ->
            val from = item.meta?.from?.takeIf { it.isNotBlank() }
            val kind = when (from?.lowercase()) {
                "catalog" -> "catalog"
                "ai" -> "ai"
                else -> "phone"
            }
            buildMap {
                put("id", item.id)
                put("mime", item.mime)
                put("createdAt", item.createdAt)
                put("kind", kind)
                // Relative path — companion prefixes baseUrl + ?token=
                put("url", "/media/${item.id}")
                item.meta?.caption?.takeIf { it.isNotBlank() }?.let { put("caption", it) }
                from?.let { put("from", it) }
            }
        }
        call.respondText(
            gson.toJson(mapOf("media" to media, "frameName" to Prefs.frameName())),
            ContentType.Application.Json,
        )
    }

    private suspend fun handleGetMedia(call: ApplicationCall) {
        val id = call.parameters["id"].orEmpty()
        val item = MediaStore.get(id)
        if (item == null) {
            call.respondText(
                gson.toJson(mapOf("error" to "not_found")),
                ContentType.Application.Json,
                HttpStatusCode.NotFound,
            )
            return
        }
        val bytes = runCatching { item.file.readBytes() }.getOrNull()
        if (bytes == null || bytes.isEmpty()) {
            call.respondText(
                gson.toJson(mapOf("error" to "empty_file")),
                ContentType.Application.Json,
                HttpStatusCode.NotFound,
            )
            return
        }
        val ct = runCatching { ContentType.parse(item.mime) }.getOrElse { ContentType.Application.OctetStream }
        call.respondBytes(bytes, ct)
    }

    private suspend fun handleDelete(call: ApplicationCall) {
        val id = call.parameters["id"].orEmpty()
        if (id.isBlank()) {
            call.respondText(
                gson.toJson(mapOf("error" to "missing_id")),
                ContentType.Application.Json,
                HttpStatusCode.BadRequest,
            )
            return
        }
        MediaStore.delete(id)
        call.respondText(gson.toJson(mapOf("ok" to true, "id" to id)), ContentType.Application.Json)
    }

    private suspend fun handleUpload(call: ApplicationCall) {
        val contentType = call.request.header(HttpHeaders.ContentType).orEmpty()
        val idHint = call.request.header("X-Media-Id")
        val captionHdr = call.request.header("X-Caption")
        val fromHdr = call.request.header("X-From")

        val result = if (contentType.contains("multipart", ignoreCase = true)) {
            receiveMultipartUpload(call)
        } else {
            val mime = contentType.ifBlank { "application/octet-stream" }
            val bytes = call.receiveChannel().toInputStream().readBytes()
            if (bytes.isEmpty()) null
            else Triple(
                idHint?.takeIf { it.isNotBlank() } ?: ("loc_" + UUID.randomUUID().toString().replace("-", "").take(12)),
                bytes,
                mime,
            ) to MediaMeta(caption = captionHdr, from = fromHdr)
        }

        if (result == null) {
            call.respondText(
                gson.toJson(mapOf("error" to "empty_body")),
                ContentType.Application.Json,
                HttpStatusCode.BadRequest,
            )
            return
        }

        val (triple, meta) = result
        val (id, bytes, mime) = triple
        val item = MediaStore.upsert(id, bytes, mime, meta = meta)
        call.respondText(
            gson.toJson(
                mapOf(
                    "ok" to true,
                    "id" to item.id,
                    "mime" to item.mime,
                    "bytes" to bytes.size,
                ),
            ),
            ContentType.Application.Json,
            HttpStatusCode.Created,
        )
    }

    private suspend fun receiveMultipartUpload(
        call: ApplicationCall,
    ): Pair<Triple<String, ByteArray, String>, MediaMeta>? {
        var id: String? = call.request.header("X-Media-Id")
        var mime: String? = null
        var bytes: ByteArray? = null
        var caption: String? = call.request.header("X-Caption")
        var from: String? = call.request.header("X-From")

        call.receiveMultipart().forEachPart { part ->
            when (part) {
                is PartData.FormItem -> {
                    when (part.name?.lowercase()) {
                        "id" -> id = part.value
                        "mime", "type", "contenttype" -> mime = part.value
                        "caption" -> caption = part.value
                        "from", "sender", "devicename" -> from = part.value
                    }
                }
                is PartData.FileItem -> {
                    bytes = part.streamProvider().readBytes()
                    if (mime.isNullOrBlank()) {
                        mime = part.contentType?.toString() ?: "application/octet-stream"
                    }
                    if (id.isNullOrBlank()) {
                        id = part.originalFileName
                            ?.substringBeforeLast('.')
                            ?.takeIf { it.isNotBlank() }
                    }
                }
                else -> Unit
            }
            part.dispose()
        }

        val data = bytes ?: return null
        val finalId = id?.takeIf { it.isNotBlank() }
            ?: ("loc_" + UUID.randomUUID().toString().replace("-", "").take(12))
        val finalMime = mime?.takeIf { it.isNotBlank() } ?: guessMime(finalId, data)
        return Triple(finalId, data, finalMime) to MediaMeta(caption = caption, from = from)
    }

    private fun guessMime(id: String, bytes: ByteArray): String {
        if (bytes.size >= 3 && bytes[0] == 0xFF.toByte() && bytes[1] == 0xD8.toByte()) return "image/jpeg"
        if (bytes.size >= 8 && bytes[0] == 0x89.toByte() && bytes[1] == 0x50.toByte()) return "image/png"
        if (id.endsWith("mp4", true) || id.contains("video", true)) return "video/mp4"
        return "image/jpeg"
    }

    private suspend fun handleDownloadUrl(call: ApplicationCall) {
        val body = runCatching { JsonParser.parseString(call.receiveText()).asJsonObject }.getOrNull()
        val url = body?.get("url")?.asString.orEmpty()
        if (url.isBlank()) {
            call.respondText(
                gson.toJson(mapOf("error" to "missing_url")),
                ContentType.Application.Json,
                HttpStatusCode.BadRequest,
            )
            return
        }
        if (!TrustedUrls.isAllowed(url)) {
            call.respondText(
                gson.toJson(mapOf("error" to "untrusted_url")),
                ContentType.Application.Json,
                HttpStatusCode.Forbidden,
            )
            return
        }
        val id = body?.get("id")?.asString?.takeIf { it.isNotBlank() }
            ?: ("dl_" + UUID.randomUUID().toString().replace("-", "").take(12))
        val mime = body?.get("mime")?.asString
            ?: body?.get("type")?.asString
            ?: "application/octet-stream"
        val meta = MediaMeta(
            caption = body?.get("caption")?.asString,
            from = body?.get("from")?.asString,
        )

        CoroutineScope(Dispatchers.IO).launch {
            runCatching {
                val req = Request.Builder().url(url).get().build()
                downloadClient.newCall(req).execute().use { resp ->
                    if (!resp.isSuccessful) {
                        Log.e(TAG, "download-url HTTP ${resp.code} $url")
                        return@use
                    }
                    val bytes = resp.body?.bytes() ?: return@use
                    val resolvedMime = resp.header("Content-Type")?.substringBefore(';')?.trim()
                        ?.takeIf { it.isNotBlank() && it != "application/octet-stream" }
                        ?: mime
                    MediaStore.upsert(id, bytes, resolvedMime, meta = meta)
                    Log.i(TAG, "download-url saved $id ${bytes.size}b")
                }
            }.onFailure { Log.e(TAG, "download-url failed: ${it.message}", it) }
        }

        call.respondText(
            gson.toJson(mapOf("status" to "downloading", "id" to id)),
            ContentType.Application.Json,
            HttpStatusCode.Accepted,
        )
    }

    private suspend fun handleGetSettings(call: ApplicationCall) {
        call.respondText(gson.toJson(settingsSnapshot()), ContentType.Application.Json)
    }

    private suspend fun handlePutSettings(call: ApplicationCall) {
        val body = runCatching { JsonParser.parseString(call.receiveText()).asJsonObject }.getOrNull()
            ?: JsonObject()
        applySettings(body)
        call.respondText(gson.toJson(settingsSnapshot()), ContentType.Application.Json)
    }

    private fun settingsSnapshot(): Map<String, Any?> = mapOf(
        "frameName" to Prefs.frameName(),
        "frameLocation" to Prefs.frameLocation(),
        "displayFilter" to Prefs.displayFilter(),
        "showClock" to Prefs.showClock(),
        "showCaption" to Prefs.showCaption(),
        "showWeather" to Prefs.showWeather(),
        "displayTextSize" to Prefs.displayTextSize(),
        "intervalSeconds" to Prefs.intervalSeconds(),
        "imageScale" to Prefs.imageScale(),
        "autoplay" to Prefs.autoplay(),
        "displayMode" to Prefs.displayMode().id,
        "pinnedMediaId" to Prefs.pinnedMediaId(),
        "brightness" to Prefs.brightness(),
        "sleepEnabled" to Prefs.sleepEnabled(),
        "sleepStartHour" to Prefs.sleepStartHour(),
        "wakeHour" to Prefs.wakeHour(),
        "sleepIdleSeconds" to Prefs.sleepIdleSeconds(),
        "cloudSyncEnabled" to Prefs.cloudSyncEnabled(),
    )

    private fun applySettings(body: JsonObject) {
        body.str("frameName")?.let { Prefs.setFrameName(it) }
        body.str("frameLocation")?.let { Prefs.setFrameLocation(it) }
        body.str("displayFilter")?.let { Prefs.setDisplayFilter(it) }
        body.bool("showClock")?.let { Prefs.setShowClock(it) }
        body.bool("showCaption")?.let { Prefs.setShowCaption(it) }
        body.bool("showWeather")?.let { Prefs.setShowWeather(it) }
        body.str("displayTextSize")?.let { Prefs.setDisplayTextSize(it) }
        body.int("intervalSeconds")?.let { Prefs.setIntervalSeconds(it) }
        body.str("imageScale")?.let { Prefs.setImageScale(it) }
        body.bool("autoplay")?.let { Prefs.setAutoplay(it) }
        body.int("brightness")?.let { Prefs.setBrightness(it) }
        body.bool("sleepEnabled")?.let { Prefs.setSleepEnabled(it) }
        body.int("sleepStartHour")?.let { Prefs.setSleepStartHour(it) }
        body.int("wakeHour")?.let { Prefs.setWakeHour(it) }
        body.int("sleepIdleSeconds")?.let { Prefs.setSleepIdleSeconds(it) }
        body.bool("cloudSyncEnabled")?.let { Prefs.setCloudSyncEnabled(it) }

        val modeRaw = body.str("displayMode")
        val pinnedRaw = if (body.has("pinnedMediaId") && !body.get("pinnedMediaId").isJsonNull) {
            body.get("pinnedMediaId").asString
        } else {
            null
        }
        val hasPinnedKey = body.has("pinnedMediaId")
        when {
            modeRaw != null && DisplayMode.fromId(modeRaw) == DisplayMode.FOCUS -> {
                val id = pinnedRaw?.takeIf { it.isNotBlank() } ?: Prefs.pinnedMediaId()
                if (!id.isNullOrBlank()) Prefs.pinMedia(id)
                else Prefs.setDisplayMode(DisplayMode.FOCUS)
            }
            modeRaw != null && DisplayMode.fromId(modeRaw) == DisplayMode.SLIDESHOW -> {
                Prefs.unpinToSlideshow()
                if (hasPinnedKey) Prefs.setPinnedMediaId(pinnedRaw?.takeIf { it.isNotBlank() })
            }
            hasPinnedKey && !pinnedRaw.isNullOrBlank() -> {
                Prefs.pinMedia(pinnedRaw)
            }
            hasPinnedKey -> Prefs.setPinnedMediaId(null)
        }
    }

    private fun JsonObject.str(key: String): String? =
        get(key)?.takeIf { !it.isJsonNull }?.asString

    private fun JsonObject.bool(key: String): Boolean? =
        get(key)?.takeIf { !it.isJsonNull }?.asBoolean

    private fun JsonObject.int(key: String): Int? =
        get(key)?.takeIf { !it.isJsonNull }?.asInt
}
