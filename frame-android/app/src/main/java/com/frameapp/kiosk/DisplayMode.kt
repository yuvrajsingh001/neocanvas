package com.frameapp.kiosk

enum class DisplayMode(val id: String) {
    FOCUS("focus"),
    SLIDESHOW("slideshow");

    companion object {
        fun fromId(raw: String?): DisplayMode =
            entries.find { it.id.equals(raw?.trim(), ignoreCase = true) } ?: SLIDESHOW
    }
}
