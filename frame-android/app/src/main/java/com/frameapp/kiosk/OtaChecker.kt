package com.frameapp.kiosk

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.content.FileProvider
import com.google.gson.Gson
import com.google.gson.annotations.SerializedName
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.security.MessageDigest

data class OtaRelease(
    val versionCode: Int,
    val versionName: String? = null,
    val apkUrl: String? = null,
    val sha256: String? = null,
    @SerializedName("checksum") val checksum: String? = null,
)

data class OtaResponse(val release: OtaRelease? = null)

/** Static OTA manifest (R2 / GitHub Releases). Express `/api/ota/latest` remains a fallback. */
data class OtaManifest(
    val versionCode: Int = 0,
    val versionName: String? = null,
    val apkUrl: String? = null,
    val sha256: String? = null,
    val checksum: String? = null,
    val release: OtaRelease? = null,
)

object OtaChecker {
    private const val TAG = "OtaChecker"
    private val client = OkHttpClient()
    private val gson = Gson()

    suspend fun checkAndMaybePrompt(context: Context): String? {
        val release = withContext(Dispatchers.IO) { fetchLatest() } ?: return null

        val current = context.packageManager.getPackageInfo(context.packageName, 0).let {
            if (Build.VERSION.SDK_INT >= 28) it.longVersionCode.toInt() else @Suppress("DEPRECATION") it.versionCode
        }
        if (release.versionCode <= current || release.apkUrl.isNullOrBlank()) return null

        val expected = (release.sha256 ?: release.checksum)?.trim()?.lowercase()?.takeIf { it.isNotBlank() }

        val out = withContext(Dispatchers.IO) {
            val file = File(context.cacheDir, "ota-${release.versionCode}.apk")
            val apkReq = Request.Builder().url(release.apkUrl).get().build()
            client.newCall(apkReq).execute().use { apkResp ->
                if (!apkResp.isSuccessful) return@withContext null
                val bytes = apkResp.body!!.bytes()
                if (expected != null) {
                    val actual = sha256Hex(bytes)
                    if (!actual.equals(expected, ignoreCase = true)) {
                        Log.e(TAG, "OTA checksum mismatch expected=$expected actual=$actual")
                        return@withContext null
                    }
                }
                file.writeBytes(bytes)
                file
            }
        } ?: return null

        installApk(context, out)
        return "Updating to ${release.versionName ?: release.versionCode}"
    }

    private fun fetchLatest(): OtaRelease? {
        val manifestUrl = Prefs.otaManifestUrl()
        if (manifestUrl.isNotBlank()) {
            runCatching {
                val req = Request.Builder().url(manifestUrl).get().build()
                client.newCall(req).execute().use { resp ->
                    if (!resp.isSuccessful) return@use null
                    val body = resp.body?.string().orEmpty()
                    val manifest = gson.fromJson(body, OtaManifest::class.java)
                    manifest.release
                        ?: OtaRelease(
                            versionCode = manifest.versionCode,
                            versionName = manifest.versionName,
                            apkUrl = manifest.apkUrl,
                            sha256 = manifest.sha256,
                            checksum = manifest.checksum,
                        ).takeIf { it.versionCode > 0 && !it.apkUrl.isNullOrBlank() }
                }
            }.onFailure { Log.w(TAG, "static OTA manifest failed: ${it.message}") }
                .getOrNull()
                ?.let { return it }
        }

        val base = Prefs.apiBaseUrl()
        if (base.isBlank()) return null
        return runCatching {
            val req = Request.Builder().url("$base/api/ota/latest").get().build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@use null
                gson.fromJson(resp.body?.string().orEmpty(), OtaResponse::class.java).release
            }
        }.onFailure { Log.w(TAG, "Express OTA fallback failed: ${it.message}") }
            .getOrNull()
    }

    private fun sha256Hex(bytes: ByteArray): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun installApk(context: Context, file: File) {
        val uri: Uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(intent)
    }
}
