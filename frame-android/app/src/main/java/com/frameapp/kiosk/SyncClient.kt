package com.frameapp.kiosk

import android.util.Log
import com.google.gson.Gson
import com.google.gson.annotations.SerializedName
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

data class RegisterBody(
    val deviceId: String,
    val friendCode: String,
    val friendCodeExpiresAt: Long,
    val name: String
)

data class SyncManifest(
    val media: List<RemoteMedia> = emptyList(),
    val pairedToken: String? = null
)

data class RemoteMedia(
    val id: String,
    val url: String,
    val mime: String,
    @SerializedName("createdAt") val createdAt: Long = 0L,
    val edit: MediaEdit? = null,
)

object SyncClient {
    private const val TAG = "SyncClient"
    private val client = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .build()
    private val gson = Gson()
    private val json = "application/json; charset=utf-8".toMediaType()

    suspend fun registerFriendCode(): Boolean = withContext(Dispatchers.IO) {
        val body = RegisterBody(
            deviceId = Prefs.deviceId(),
            friendCode = FriendCode.ensureValid(),
            friendCodeExpiresAt = FriendCode.expiryMs(),
            name = Prefs.frameName()
        )
        val req = Request.Builder()
            .url("${Prefs.apiBaseUrl()}/api/frames/register")
            .post(gson.toJson(body).toRequestBody(json))
            .build()
        client.newCall(req).execute().use { resp ->
            Log.i(TAG, "register ${resp.code} ${Prefs.deviceId()}")
            resp.isSuccessful
        }
    }

    suspend fun pullAndApply(): Int = withContext(Dispatchers.IO) {
        val url = "${Prefs.apiBaseUrl()}/api/frames/${Prefs.deviceId()}/sync"
        val builder = Request.Builder().url(url).get()
        Prefs.pairedToken()?.let { builder.header("X-Frame-Token", it) }
        val req = builder.build()
        client.newCall(req).execute().use { resp ->
            val body = resp.body?.string().orEmpty()
            if (!resp.isSuccessful) {
                Log.e(TAG, "sync HTTP ${resp.code}: $body")
                return@withContext 0
            }
            val manifest = gson.fromJson(body, SyncManifest::class.java)
            Log.i(TAG, "sync manifest media=${manifest.media.size}")
            manifest.pairedToken?.let { Prefs.setPairedToken(it) }
            var added = 0
            // Merge-only: never delete local files based on cloud manifest.
            // Local Wi‑Fi uploads are authoritative; an empty lab/cloud list used
            // to wipe the wall every 15s (remoteIds empty → delete everything).
            for (remote in manifest.media) {
                val existing = MediaStore.list().any { it.id == remote.id }
                if (existing) {
                    MediaStore.writeEdit(remote.id, remote.edit)
                    continue
                }
                val bytes = download(remote.url) ?: continue
                MediaStore.upsert(remote.id, bytes, remote.mime, remote.edit)
                added++
                Log.i(TAG, "downloaded ${remote.id} ${bytes.size}b")
            }
            added
        }
    }

    private fun download(url: String): ByteArray? {
        val absolute = if (url.startsWith("http")) url else "${Prefs.apiBaseUrl()}$url"
        val req = Request.Builder().url(absolute).get().build()
        client.newCall(req).execute().use { resp ->
            if (!resp.isSuccessful) {
                Log.e(TAG, "download HTTP ${resp.code} $absolute")
                return null
            }
            return resp.body?.bytes()
        }
    }
}
