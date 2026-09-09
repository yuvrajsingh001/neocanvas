package com.frameapp.kiosk

import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.Paint
import android.view.View
import android.widget.ImageView

enum class DisplayFilter(val id: String, val label: String) {
    CLASSIC("classic", "Classic"),
    PAPER("paper", "Paper"),
    INK("ink", "Ink"),
    GRAYSCALE("grayscale", "Grayscale");

    companion object {
        fun fromId(raw: String?): DisplayFilter {
            val id = raw?.trim()?.lowercase().orEmpty()
            return entries.firstOrNull { it.id == id } ?: CLASSIC
        }
    }

    fun colorMatrix(): ColorMatrix = when (this) {
        CLASSIC -> ColorMatrix()
        GRAYSCALE -> ColorMatrix().apply { setSaturation(0f) }
        PAPER -> ColorMatrix(
            floatArrayOf(
                0.95f, 0.05f, 0.02f, 0f, 12f,
                0.04f, 0.92f, 0.03f, 0f, 8f,
                0.02f, 0.04f, 0.85f, 0f, 4f,
                0f, 0f, 0f, 1f, 0f,
            ),
        )
        INK -> ColorMatrix().apply {
            setSaturation(0f)
            val contrast = 1.35f
            val translate = (-0.5f * contrast + 0.5f) * 255f
            postConcat(
                ColorMatrix(
                    floatArrayOf(
                        contrast, 0f, 0f, 0f, translate,
                        0f, contrast, 0f, 0f, translate,
                        0f, 0f, contrast, 0f, translate,
                        0f, 0f, 0f, 1f, 0f,
                    ),
                ),
            )
        }
    }

    fun colorFilter(): ColorMatrixColorFilter = ColorMatrixColorFilter(colorMatrix())
}

object DisplayFilterApplier {
    fun apply(imageView: ImageView, filter: DisplayFilter) {
        imageView.colorFilter = if (filter == DisplayFilter.CLASSIC) null else filter.colorFilter()
    }

    fun applyLayer(view: View, filter: DisplayFilter) {
        if (filter == DisplayFilter.CLASSIC) {
            view.setLayerType(View.LAYER_TYPE_NONE, null)
            return
        }
        val paint = Paint().apply { colorFilter = filter.colorFilter() }
        view.setLayerType(View.LAYER_TYPE_HARDWARE, paint)
    }
}
