package com.frameapp.kiosk

import android.content.Context
import com.google.gson.Gson
import java.io.File

data class MediaItem(
    val id: String,
    val file: File,
    val mime: String,
    val createdAt: Long,
    val edit: MediaEdit? = null,
    val meta: MediaMeta? = null,
) {
    val isVideo: Boolean get() = mime.startsWith("video/")
}

object MediaStore {
    private lateinit var root: File
    private const val MIN_FREE_BYTES = 1L * 1024 * 1024 * 1024 // 1 GB
    private val gson = Gson()

    fun init(context: Context) {
        root = File(context.filesDir, "media").also { it.mkdirs() }
    }

    fun rootDir(): File = root

    fun list(): List<MediaItem> {
        return root.listFiles()
            ?.filter {
                it.isFile &&
                    !it.name.endsWith(".edit.json") &&
                    !it.name.endsWith(".meta.json") &&
                    !it.name.endsWith(".part")
            }
            ?.mapNotNull { f ->
                val name = f.name
                val id = name.substringBeforeLast('.')
                val ext = name.substringAfterLast('.', "").lowercase()
                val mime = when (ext) {
                    "jpg", "jpeg" -> "image/jpeg"
                    "png" -> "image/png"
                    "webp" -> "image/webp"
                    "mp4" -> "video/mp4"
                    "webm" -> "video/webm"
                    else -> return@mapNotNull null
                }
                // Skip empty / incomplete writes (would flash a blank frame)
                if (f.length() < 32L) return@mapNotNull null
                MediaItem(id, f, mime, f.lastModified(), readEdit(id), MediaMetaStore.read(root, id))
            }
            ?.sortedBy { it.createdAt }
            ?: emptyList()
    }

    fun get(id: String): MediaItem? {
        if (id.isBlank()) return null
        return list().find { it.id == id }
    }

    fun upsert(
        id: String,
        bytes: ByteArray,
        mime: String,
        edit: MediaEdit? = null,
        meta: MediaMeta? = null,
    ): MediaItem {
        val ext = when {
            mime.contains("png") -> "png"
            mime.contains("webp") -> "webp"
            mime.contains("mp4") -> "mp4"
            mime.contains("webm") -> "webm"
            else -> "jpg"
        }
        val file = File(root, "$id.$ext")
        // Write via temp + rename so list() never sees a deleted gap mid-upload.
        val tmp = File(root, "$id.$ext.part")
        tmp.writeBytes(bytes)
        root.listFiles()
            ?.filter {
                it.name.startsWith("$id.") &&
                    it != tmp &&
                    !it.name.endsWith(".edit.json") &&
                    !it.name.endsWith(".meta.json") &&
                    !it.name.endsWith(".part")
            }
            ?.forEach { it.delete() }
        if (!tmp.renameTo(file)) {
            file.writeBytes(bytes)
            tmp.delete()
        }
        writeEdit(id, edit)
        if (meta != null) MediaMetaStore.write(root, id, meta)
        pruneIfNeeded()
        val item = MediaItem(id, file, mime, file.lastModified(), edit, meta ?: MediaMetaStore.read(root, id))
        MediaEvents.notifyChanged()
        return item
    }

    fun writeEdit(id: String, edit: MediaEdit?) {
        val sidecar = File(root, "$id.edit.json")
        if (edit == null || edit.isIdentity()) {
            if (sidecar.exists()) sidecar.delete()
            return
        }
        sidecar.writeText(gson.toJson(edit))
    }

    fun readEdit(id: String): MediaEdit? {
        val sidecar = File(root, "$id.edit.json")
        if (!sidecar.exists()) return null
        return runCatching { gson.fromJson(sidecar.readText(), MediaEdit::class.java) }.getOrNull()
    }

    fun delete(id: String) {
        root.listFiles()?.filter { it.name.startsWith("$id.") }?.forEach { it.delete() }
        MediaEvents.notifyChanged()
    }

    fun clearAll() {
        root.listFiles()?.forEach { it.delete() }
        MediaEvents.notifyChanged()
    }

    fun pruneIfNeeded() {
        val free = root.usableSpace
        if (free >= MIN_FREE_BYTES) return
        val items = list()
        for (item in items) {
            if (root.usableSpace >= MIN_FREE_BYTES) break
            item.file.delete()
            File(root, "${item.id}.edit.json").delete()
            File(root, "${item.id}.meta.json").delete()
        }
    }
}
