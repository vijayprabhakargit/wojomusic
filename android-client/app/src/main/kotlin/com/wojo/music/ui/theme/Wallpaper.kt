package com.wojo.music.ui.theme

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.lerp
import com.wojo.music.theme.WojoPalette
import kotlin.math.abs

/**
 * The per-theme backdrop scenery, drawn natively so it matches the web client's
 * SVG landscapes. Every coordinate is a fraction of the canvas, with the horizon
 * around 0.55-0.62 of the height, so the composition reads well on a tall phone
 * screen as well as a wide one.
 */
private val STARS = listOf(
    Triple(0.06f, 0.09f, 1.5f), Triple(0.17f, 0.05f, 1.0f), Triple(0.26f, 0.13f, 1.7f),
    Triple(0.34f, 0.07f, 1.1f), Triple(0.43f, 0.16f, 1.4f), Triple(0.52f, 0.06f, 1.0f),
    Triple(0.61f, 0.12f, 1.6f), Triple(0.70f, 0.19f, 1.1f), Triple(0.79f, 0.08f, 1.5f),
    Triple(0.88f, 0.15f, 1.0f), Triple(0.94f, 0.06f, 1.3f), Triple(0.13f, 0.24f, 1.0f),
    Triple(0.38f, 0.27f, 1.2f), Triple(0.57f, 0.25f, 1.0f), Triple(0.83f, 0.28f, 1.1f),
)

/** (x, y, radius) as fractions of width. */
private val BOKEH = listOf(
    Triple(0.16f, 0.30f, 0.036f), Triple(0.34f, 0.22f, 0.026f), Triple(0.50f, 0.32f, 0.030f),
    Triple(0.68f, 0.20f, 0.024f), Triple(0.86f, 0.28f, 0.032f), Triple(0.24f, 0.46f, 0.042f),
    Triple(0.44f, 0.54f, 0.050f), Triple(0.64f, 0.48f, 0.038f), Triple(0.84f, 0.55f, 0.044f),
    Triple(0.10f, 0.60f, 0.034f), Triple(0.94f, 0.62f, 0.030f), Triple(0.54f, 0.68f, 0.046f),
)

private fun sky(p: WojoPalette, tint: Float = 0.22f): Brush =
    Brush.verticalGradient(
        listOf(
            lerp(p.bg3, p.accent, tint),
            lerp(p.bg, p.bg3, 0.45f),
            p.bg
        )
    )

/** A soft radial glow centred on (cx, cy) fractions. */
private fun DrawScope.glow(color: Color, cx: Float, cy: Float, radius: Float, alpha: Float) {
    val center = Offset(size.width * cx, size.height * cy)
    val r = maxOf(size.width, size.height) * radius
    drawCircle(
        brush = Brush.radialGradient(listOf(color.copy(alpha = alpha), Color.Transparent), center = center, radius = r),
        radius = r,
        center = center
    )
}

private fun DrawScope.stars() {
    STARS.forEach { (x, y, r) ->
        drawCircle(Color.White.copy(alpha = 0.75f), r * size.width / 380f, Offset(size.width * x, size.height * y))
    }
}

/** A smooth, low-amplitude ridgeline with [segments] peaks. */
private fun DrawScope.ridge(
    baseY: Float,
    amp: Float,
    segments: Int,
    color: Color,
    phase: Int = 0
) {
    val w = size.width
    val h = size.height
    val segW = w / segments
    val path = Path().apply {
        moveTo(0f, h * baseY)
        for (s in 1..segments) {
            val peakX = (s - 1) * segW + segW / 2f
            val alt = if ((s + phase) % 2 == 0) amp else amp * 0.55f
            quadraticBezierTo(peakX, h * (baseY - alt), s * segW, h * baseY)
        }
        lineTo(w, h)
        lineTo(0f, h)
        close()
    }
    drawPath(path, color)
}

private fun DrawScope.pine(x: Float, baseY: Float, height: Float, width: Float, color: Color) {
    val cx = size.width * x
    val by = size.height * baseY
    val pw = size.width * width
    val ph = size.height * height
    val path = Path().apply {
        moveTo(cx - pw / 2f, by)
        lineTo(cx, by - ph)
        lineTo(cx + pw / 2f, by)
        close()
    }
    drawPath(path, color)
}

private fun DrawScope.mistBand(yFraction: Float, color: Color, alpha: Float) {
    val top = size.height * (yFraction - 0.08f)
    drawRect(
        brush = Brush.verticalGradient(listOf(Color.Transparent, color.copy(alpha = alpha), Color.Transparent)),
        topLeft = Offset(0f, top),
        size = Size(size.width, size.height * 0.28f)
    )
}

/** The theme's landscape. */
fun DrawScope.drawThemeScene(p: WojoPalette) {
    val w = size.width
    val h = size.height

    when (p.id) {
        "midnight-aero" -> {
            drawRect(sky(p))
            glow(p.accent, 0.72f, 0.18f, 0.75f, 0.35f)
            glow(p.brown, 0.14f, 0.82f, 0.85f, 0.30f)
            stars()
            drawCircle(Color.White.copy(alpha = 0.14f), w * 0.13f, Offset(w * 0.72f, h * 0.18f))
            drawCircle(lerp(Color.White, p.accent, 0.15f), w * 0.072f, Offset(w * 0.72f, h * 0.18f))
            ridge(0.60f, 0.055f, 6, lerp(p.brown, p.bg, 0.45f).copy(alpha = 0.75f), 0)
            ridge(0.69f, 0.070f, 7, lerp(p.burgundy, p.bg, 0.55f).copy(alpha = 0.85f), 1)
            ridge(0.80f, 0.055f, 5, p.bg.copy(alpha = 0.95f), 0)
            mistBand(0.62f, p.accent, 0.10f)
        }
        "mocha" -> {
            drawRect(sky(p, 0.30f))
            glow(p.gold, 0.66f, 0.30f, 0.65f, 0.45f)
            drawCircle(lerp(p.gold, Color.White, 0.45f).copy(alpha = 0.55f), w * 0.11f, Offset(w * 0.66f, h * 0.30f))
            BOKEH.take(6).forEach { (x, y, r) ->
                drawCircle(p.gold.copy(alpha = 0.22f), w * r, Offset(w * x, h * y))
            }
            ridge(0.72f, 0.045f, 6, lerp(p.brown, p.bg, 0.35f).copy(alpha = 0.9f), 0)
            // distant stalks
            listOf(0.18f, 0.28f, 0.80f, 0.90f).forEach { x ->
                drawRect(
                    p.brown.copy(alpha = 0.35f),
                    topLeft = Offset(w * x, h * 0.52f),
                    size = Size(w * 0.008f, h * 0.30f)
                )
            }
        }
        "aurora" -> {
            drawRect(sky(p, 0.26f))
            stars()
            val ribbon = { y: Float, amp: Float, color: Color ->
                val path = Path().apply {
                    moveTo(-w * 0.1f, h * y)
                    cubicTo(w * 0.3f, h * (y - amp), w * 0.6f, h * (y + amp), w * 1.1f, h * (y - amp * 0.6f))
                }
                drawPath(
                    path,
                    brush = Brush.horizontalGradient(
                        listOf(Color.Transparent, color.copy(alpha = 0.75f), color.copy(alpha = 0.35f), Color.Transparent)
                    ),
                    style = Stroke(width = h * 0.075f, cap = StrokeCap.Round)
                )
            }
            ribbon(0.26f, 0.05f, p.accent)
            ribbon(0.38f, 0.06f, p.burgundy)
            ribbon(0.19f, 0.04f, p.brown)
            ridge(0.66f, 0.050f, 6, lerp(p.brown, p.bg, 0.5f).copy(alpha = 0.8f), 0)
            ridge(0.78f, 0.055f, 5, p.bg.copy(alpha = 0.95f), 1)
            mistBand(0.64f, p.accent, 0.10f)
        }
        "tide" -> {
            drawRect(sky(p, 0.24f))
            glow(p.accent, 0.66f, 0.16f, 0.6f, 0.40f)
            drawCircle(Color.White.copy(alpha = 0.85f), w * 0.055f, Offset(w * 0.66f, h * 0.16f))
            // water
            val horizon = 0.62f
            drawRect(
                brush = Brush.verticalGradient(
                    listOf(lerp(p.bg, p.accent, 0.35f), p.bg)
                ),
                topLeft = Offset(0f, h * horizon),
                size = Size(w, h * (1f - horizon))
            )
            // moonlight reflection + ripples
            drawRect(
                brush = Brush.verticalGradient(listOf(p.accent.copy(alpha = 0.35f), Color.Transparent)),
                topLeft = Offset(w * 0.56f, h * horizon),
                size = Size(w * 0.2f, h * (1f - horizon))
            )
            var i = 0
            while (i < 8) {
                val y = h * (horizon + 0.05f + i * 0.045f)
                val inset = w * (0.05f + (i % 3) * 0.06f)
                drawLine(
                    p.accent.copy(alpha = 0.22f),
                    Offset(inset, y),
                    Offset(w - inset * (0.6f + 0.2f * (i % 2)), y),
                    strokeWidth = size.height * 0.0035f,
                    cap = StrokeCap.Round
                )
                i++
            }
            drawLine(p.accent.copy(alpha = 0.3f), Offset(0f, h * horizon), Offset(w, h * horizon), strokeWidth = h * 0.004f)
        }
        "ember" -> {
            drawRect(
                Brush.linearGradient(
                    listOf(lerp(p.bg, p.brown, 0.35f), p.bg),
                    start = Offset(0f, 0f),
                    end = Offset(w, h)
                )
            )
            glow(p.accent, 0.46f, 0.66f, 0.7f, 0.45f)
            BOKEH.forEach { (x, y, r) ->
                drawCircle(p.gold.copy(alpha = 0.20f), w * r, Offset(w * x, h * y))
            }
            listOf(0.42f to 0.05f, 0.55f to 0.07f, 0.68f to 0.045f).forEach { (x, r) ->
                drawCircle(lerp(p.gold, Color.White, 0.3f).copy(alpha = 0.30f), w * r, Offset(w * x, h * 0.62f))
            }
        }
        "sunset" -> {
            drawRect(sky(p, 0.35f))
            glow(p.accent, 0.5f, 0.62f, 0.5f, 0.55f)
            drawRect(
                brush = Brush.verticalGradient(
                    listOf(lerp(p.accent, p.bg, 0.35f), lerp(p.bg, p.burgundy, 0.25f))
                ),
                topLeft = Offset(0f, h * 0.63f),
                size = Size(w, h * 0.37f)
            )
            drawCircle(lerp(p.gold, Color.White, 0.5f), w * 0.085f, Offset(w * 0.5f, h * 0.615f))
            // palms
            listOf(0.12f, 0.88f).forEach { x ->
                drawRect(p.bg.copy(alpha = 0.9f), topLeft = Offset(w * x, h * 0.44f), size = Size(w * 0.008f, h * 0.20f))
                val tip = Offset(w * x, h * 0.44f)
                drawPath(
                    Path().apply {
                        moveTo(tip.x, tip.y)
                        cubicTo(tip.x - w * 0.07f, tip.y - h * 0.03f, tip.x - w * 0.11f, tip.y - h * 0.02f, tip.x - w * 0.14f, tip.y)
                        cubicTo(tip.x - w * 0.10f, tip.y + h * 0.005f, tip.x - w * 0.05f, tip.y + h * 0.01f, tip.x, tip.y + h * 0.015f)
                        close()
                    },
                    p.bg.copy(alpha = 0.92f)
                )
            }
            var i = 0
            while (i < 4) {
                val y = h * (0.70f + i * 0.06f)
                drawLine(
                    lerp(p.gold, Color.White, 0.3f).copy(alpha = 0.30f),
                    Offset(w * 0.32f, y),
                    Offset(w * 0.68f, y),
                    strokeWidth = h * 0.004f,
                    cap = StrokeCap.Round
                )
                i++
            }
        }
        "dusk" -> {
            drawRect(sky(p, 0.30f))
            glow(p.accent, 0.58f, 0.60f, 0.6f, 0.40f)
            stars()
            ridge(0.58f, 0.060f, 6, lerp(p.burgundy, p.bg, 0.35f).copy(alpha = 0.7f), 1)
            ridge(0.68f, 0.070f, 7, lerp(p.brown, p.bg, 0.45f).copy(alpha = 0.85f), 0)
            ridge(0.80f, 0.050f, 5, p.bg.copy(alpha = 0.95f), 1)
            mistBand(0.60f, p.accent, 0.10f)
        }
        "sage" -> {
            drawRect(sky(p, 0.26f))
            glow(p.accent, 0.72f, 0.20f, 0.5f, 0.30f)
            drawCircle(Color.White.copy(alpha = 0.35f), w * 0.05f, Offset(w * 0.72f, h * 0.20f))
            // three pine layers, furthest first
            listOf(
                Triple(0.55f, 0.16f, 0.20f),
                Triple(0.62f, 0.22f, 0.30f),
                Triple(0.72f, 0.30f, 0.45f)
            ).forEachIndexed { layer, (baseY, height, alpha) ->
                val color = lerp(p.bg, p.brown, 0.20f + 0.12f * layer).copy(alpha = alpha + 0.45f)
                listOf(0.08f, 0.24f, 0.40f, 0.56f, 0.72f, 0.88f).forEachIndexed { i, x ->
                    pine(x + (if (layer % 2 == 0) 0f else 0.06f), baseY, height * (if (abs(i - 3) % 2 == 0) 1f else 0.85f), 0.16f - layer * 0.03f, color)
                }
            }
            mistBand(0.58f, p.accent, 0.12f)
        }
        "noir" -> {
            drawRect(sky(p, 0.10f))
            glow(Color.White, 0.30f, 0.20f, 0.45f, 0.22f)
            drawCircle(Color.White.copy(alpha = 0.8f), w * 0.045f, Offset(w * 0.30f, h * 0.20f))
            stars()
            ridge(0.58f, 0.050f, 6, lerp(p.bg3, Color.White, 0.10f).copy(alpha = 0.55f), 0)
            ridge(0.68f, 0.060f, 7, p.bg3.copy(alpha = 0.7f), 1)
            ridge(0.80f, 0.045f, 5, p.bg.copy(alpha = 0.95f), 0)
            glow(p.gold, 0.78f, 0.94f, 0.5f, 0.18f)
        }
        else -> { // champagne (light)
            drawRect(
                Brush.verticalGradient(
                    listOf(lerp(p.bg3, Color.White, 0.35f), p.bg3, p.bg)
                )
            )
            glow(p.gold, 0.66f, 0.26f, 0.5f, 0.40f)
            drawCircle(lerp(p.gold, Color.White, 0.6f).copy(alpha = 0.7f), w * 0.075f, Offset(w * 0.66f, h * 0.26f))
            ridge(0.58f, 0.045f, 6, lerp(p.brown, p.bg3, 0.55f).copy(alpha = 0.45f), 0)
            ridge(0.68f, 0.055f, 6, lerp(p.brown, p.bg3, 0.30f).copy(alpha = 0.50f), 1)
            ridge(0.80f, 0.045f, 5, lerp(p.brown, p.bg, 0.35f).copy(alpha = 0.55f), 0)
            mistBand(0.56f, Color.White, 0.22f)
        }
    }
}

/** Atmosphere: a readability overlay plus a vignette, drawn un-blurred. */
fun DrawScope.drawAtmosphere(p: WojoPalette) {
    val w = size.width
    val h = size.height
    drawRect(Color.Black.copy(alpha = if (p.isDark) 0.28f else 0.10f))
    drawRect(
        Brush.radialGradient(
            colors = listOf(Color.Transparent, Color.Black.copy(alpha = if (p.isDark) 0.55f else 0.18f)),
            center = Offset(w / 2f, h / 2f),
            radius = maxOf(w, h) * 0.75f
        )
    )
}
