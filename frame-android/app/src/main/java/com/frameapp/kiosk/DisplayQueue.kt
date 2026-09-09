package com.frameapp.kiosk

/**
 * Resolves which media the wall should show for the current display mode.
 * Frame Prefs are source of truth (Focus vs Slideshow).
 */
object DisplayQueue {
    fun visibleLibrary(): List<MediaItem> =
        MediaStore.list().filterNot { Prefs.isPhotoHidden(it.id) }

    fun resolve(): List<MediaItem> {
        val visible = visibleLibrary()
        if (visible.isEmpty()) return emptyList()
        return when (Prefs.displayMode()) {
            DisplayMode.FOCUS -> {
                val pinned = Prefs.pinnedMediaId()
                val match = pinned?.let { id -> visible.find { it.id == id } }
                listOf(match ?: visible.first())
            }
            DisplayMode.SLIDESHOW -> visible
        }
    }

    fun shouldAutoAdvance(itemCount: Int = resolve().size): Boolean =
        Prefs.displayMode() == DisplayMode.SLIDESHOW &&
            Prefs.autoplay() &&
            itemCount > 1
}
