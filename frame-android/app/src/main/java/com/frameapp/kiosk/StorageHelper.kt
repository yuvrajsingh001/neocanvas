package com.frameapp.kiosk

import android.content.Context
import android.os.Environment
import android.os.StatFs
import java.io.File
import java.text.DecimalFormat

object StorageHelper {

    data class StorageBreakdown(
        val totalBytes: Long,
        val freeBytes: Long,
        val usedBytes: Long,
        val mediaBytes: Long,
        val systemBytes: Long,
        val photoCount: Int,
        val isSdCardPresent: Boolean,
        val sdTotalBytes: Long,
        val sdFreeBytes: Long,
    )

    fun getBreakdown(context: Context): StorageBreakdown {
        var totalBytes = 0L
        var freeBytes = 0L
        try {
            val dataDir = Environment.getDataDirectory()
            val stat = StatFs(dataDir.path)
            val blockSize = stat.blockSizeLong
            totalBytes = stat.blockCountLong * blockSize
            freeBytes = stat.availableBlocksLong * blockSize
        } catch (_: Exception) {
            totalBytes = 8L * 1024 * 1024 * 1024 // fallback 8 GB
            freeBytes = 5L * 1024 * 1024 * 1024
        }

        val mediaFiles = try {
            MediaStore.list()
        } catch (_: Exception) {
            emptyList()
        }
        var mediaBytes = 0L
        for (item in mediaFiles) {
            if (item.file.exists()) {
                mediaBytes += item.file.length()
            }
        }

        val usedBytes = (totalBytes - freeBytes).coerceAtLeast(0L)
        val systemBytes = (usedBytes - mediaBytes).coerceAtLeast(0L)

        // Check SD Card presence
        var sdPresent = false
        var sdTotal = 0L
        var sdFree = 0L
        val sdPaths = listOf("/storage/sdcard1", "/storage/extsd", "/storage/sdcard0", "/mnt/extsd")
        for (p in sdPaths) {
            val f = File(p)
            if (f.exists() && f.canRead() && f.totalSpace > 0) {
                sdPresent = true
                sdTotal = f.totalSpace
                sdFree = f.freeSpace
                break
            }
        }

        return StorageBreakdown(
            totalBytes = totalBytes,
            freeBytes = freeBytes,
            usedBytes = usedBytes,
            mediaBytes = mediaBytes,
            systemBytes = systemBytes,
            photoCount = mediaFiles.size,
            isSdCardPresent = sdPresent,
            sdTotalBytes = sdTotal,
            sdFreeBytes = sdFree,
        )
    }

    fun formatSize(bytes: Long): String {
        if (bytes <= 0) return "0 MB"
        val df = DecimalFormat("#.##")
        val kb = bytes / 1024.0
        val mb = kb / 1024.0
        val gb = mb / 1024.0

        return when {
            gb >= 1.0 -> "${df.format(gb)} GB"
            mb >= 1.0 -> "${df.format(mb)} MB"
            else -> "${df.format(kb)} KB"
        }
    }
}
