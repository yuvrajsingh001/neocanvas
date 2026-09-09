package com.frameapp.kiosk

import android.graphics.Rect
import android.widget.FrameLayout
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

data class MediaEdit(
    val zoom: Float = 1f,
    val panX: Float = 0f,
    val panY: Float = 0f,
    val rotation: Int = 0,
    val framePreset: String = "original",
    val frameOrientation: String = "landscape",
) {
    fun isIdentity(): Boolean {
        return zoom <= 1.001f &&
            panX == 0f &&
            panY == 0f &&
            rotation == 0 &&
            (framePreset == "original" || framePreset.isBlank())
    }
}

object MediaCrop {
    fun apply(
        clip: FrameLayout,
        playerView: PlayerView,
        videoW: Int,
        videoH: Int,
        edit: MediaEdit?,
        scaleMode: String = "fill",
    ) {
        val boxW = clip.width
        val boxH = clip.height
        if (boxW <= 0 || boxH <= 0 || videoW <= 0 || videoH <= 0 || edit == null || edit.isIdentity()) {
            clip.clipBounds = null
            playerView.layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT,
            )
            playerView.resizeMode = if (scaleMode == "fit") {
                AspectRatioFrameLayout.RESIZE_MODE_FIT
            } else {
                AspectRatioFrameLayout.RESIZE_MODE_ZOOM
            }
            return
        }

        val layout = layout(boxW, boxH, videoW, videoH, edit)
        val left = max(0, ((boxW - layout.viewW) / 2f).roundToInt())
        val top = max(0, ((boxH - layout.viewH) / 2f).roundToInt())
        clip.clipBounds = Rect(left, top, left + layout.viewW, top + layout.viewH)
        playerView.resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FILL
        playerView.layoutParams = FrameLayout.LayoutParams(layout.displayW, layout.displayH).apply {
            leftMargin = left + layout.displayX
            topMargin = top + layout.displayY
        }
    }

    private data class Layout(
        val viewW: Int,
        val viewH: Int,
        val displayX: Int,
        val displayY: Int,
        val displayW: Int,
        val displayH: Int,
    )

    private fun layout(
        boxW: Int,
        boxH: Int,
        sourceW: Int,
        sourceH: Int,
        edit: MediaEdit,
    ): Layout {
        val rot = if (edit.rotation == 90 || edit.rotation == 270) {
            sourceH to sourceW
        } else {
            sourceW to sourceH
        }
        val rotW = rot.first.toFloat()
        val rotH = rot.second.toFloat()
        val crop = cropRect(rotW, rotH, edit)
        val cropAspect = crop.width / max(1f, crop.height)
        var viewW = boxW.toFloat()
        var viewH = boxW / cropAspect
        if (viewH > boxH) {
            viewH = boxH.toFloat()
            viewW = boxH * cropAspect
        }
        val scale = viewW / crop.width
        return Layout(
            viewW = viewW.roundToInt().coerceAtLeast(1),
            viewH = viewH.roundToInt().coerceAtLeast(1),
            displayX = (-crop.originX * scale).roundToInt(),
            displayY = (-crop.originY * scale).roundToInt(),
            displayW = (rotW * scale).roundToInt().coerceAtLeast(1),
            displayH = (rotH * scale).roundToInt().coerceAtLeast(1),
        )
    }

    private data class Crop(val originX: Float, val originY: Float, val width: Float, val height: Float)

    private fun cropRect(rotW: Float, rotH: Float, edit: MediaEdit): Crop {
        val zoom = max(1f, edit.zoom)
        val targetAspect = cropAspect(edit.framePreset, edit.frameOrientation)
        var cropW: Float
        var cropH: Float
        if (targetAspect == null) {
            cropW = rotW / zoom
            cropH = rotH / zoom
        } else if (rotW / rotH > targetAspect) {
            cropH = rotH / zoom
            cropW = cropH * targetAspect
        } else {
            cropW = rotW / zoom
            cropH = cropW / targetAspect
        }
        cropW = min(cropW, rotW)
        cropH = min(cropH, rotH)
        val maxPanX = max(0f, rotW - cropW)
        val maxPanY = max(0f, rotH - cropH)
        val originX = maxPanX * ((edit.panX + 1f) / 2f)
        val originY = maxPanY * ((edit.panY + 1f) / 2f)
        return Crop(
            originX = originX.coerceIn(0f, maxPanX),
            originY = originY.coerceIn(0f, maxPanY),
            width = max(1f, cropW),
            height = max(1f, cropH),
        )
    }

    private fun cropAspect(preset: String, orientation: String): Float? {
        val landscape = when (preset) {
            "10.1" -> 21.5f / 13.5f
            "15.6" -> 16f / 9f
            else -> return null
        }
        return if (orientation == "portrait") 1f / landscape else landscape
    }
}
