package com.frameapp.kiosk

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.util.AttributeSet
import android.view.View

/**
 * Atmosphere background — matches mobile Atmosphere.tsx light museum look:
 * warm off-white (#F0ECE3) with a soft top gold ambient wash.
 */
class AtmosphereView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0,
) : View(context, attrs, defStyleAttr) {

    private val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.parseColor("#F0ECE3")
        style = Paint.Style.FILL
    }

    private val goldGlowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.argb(15, 196, 162, 101) // #C4A265 ~6%
        style = Paint.Style.FILL
    }

    init {
        setWillNotDraw(false)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val w = width.toFloat()
        val h = height.toFloat()
        if (w <= 0 || h <= 0) return

        canvas.drawRect(0f, 0f, w, h, bgPaint)

        val r = (w * 0.42f).coerceAtLeast(280f)
        canvas.drawCircle(w * 0.5f, h * -0.08f, r, goldGlowPaint)
    }
}
