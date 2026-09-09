package com.frameapp.kiosk

import com.google.gson.Gson
import java.io.File

data class MediaMeta(
    val caption: String? = null,
    val from: String? = null,
)

object MediaMetaStore {
    private val gson = Gson()

    fun pathFor(root: File, id: String): File = File(root, "$id.meta.json")

    fun read(root: File, id: String): MediaMeta? {
        val f = pathFor(root, id)
        if (!f.exists()) return null
        return runCatching { gson.fromJson(f.readText(), MediaMeta::class.java) }.getOrNull()
    }

    fun write(root: File, id: String, meta: MediaMeta?) {
        val f = pathFor(root, id)
        if (meta == null || (meta.caption.isNullOrBlank() && meta.from.isNullOrBlank())) {
            if (f.exists()) f.delete()
            return
        }
        f.writeText(gson.toJson(meta))
    }
}
