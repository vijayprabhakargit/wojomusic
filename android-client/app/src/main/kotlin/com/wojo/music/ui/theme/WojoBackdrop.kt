package com.wojo.music.ui.theme

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import com.wojo.music.WojoColors

/**
 * Full-screen Aero backdrop, sitting behind every screen:
 *   1. the active theme's wallpaper (soft radial colour blobs),
 *   2. the current song's artwork, blurred into it, when available,
 *   3. a dark atmosphere layer, then a vignette.
 *
 * Compose has no true backdrop blur, so the artwork is decoded tiny and drawn
 * up with a low filter quality — a cheap, API-independent blur.
 */
private fun DrawScope.drawWojoBackdrop(artwork: ImageBitmap?) {
    val palette = WojoColors.palette
    val w = size.width
    val h = size.height

    drawRect(palette.bg)
    drawRect(Brush.verticalGradient(listOf(palette.bg3.copy(alpha = 0.55f), palette.bg)))

    // Blurred artwork wash (stretched blur, so aspect does not matter).
    if (artwork != null) {
        drawImage(
            image = artwork,
            srcOffset = IntOffset.Zero,
            srcSize = IntSize(artwork.width, artwork.height),
            dstOffset = IntOffset.Zero,
            dstSize = IntSize(w.toInt(), h.toInt()),
            alpha = 0.55f,
            filterQuality = FilterQuality.Low
        )
    }

    // Theme wallpaper blobs.
    WojoColors.WallpaperBlobs.forEach { blob ->
        val center = Offset(w * blob.cx, h * blob.cy)
        val radius = maxOf(w, h) * blob.radius
        drawCircle(
            brush = Brush.radialGradient(listOf(blob.color, Color.Transparent), center = center, radius = radius),
            radius = radius,
            center = center
        )
    }

    // Distant, theme-tinted ridgelines for a wide-vista landscape feel —
    // the Android counterpart to the web's per-theme SVG landscapes.
    val ridges = listOf(
        palette.brown.copy(alpha = 0.20f),
        palette.burgundy.copy(alpha = 0.16f),
        palette.bg3.copy(alpha = 0.60f)
    )
    ridges.forEachIndexed { i, color ->
        val baseY = h * (0.58f + 0.11f * i)
        val amp = h * 0.045f
        val segments = 6
        val segW = w / segments
        val path = Path().apply {
            moveTo(0f, baseY)
            for (s in 1..segments) {
                val peakX = (s - 1) * segW + segW / 2f
                val peakY = baseY - if (s % 2 == 0) amp else amp * 0.55f
                quadraticBezierTo(peakX, peakY, s * segW, baseY + amp * 0.18f)
            }
            lineTo(w, h)
            lineTo(0f, h)
            close()
        }
        drawPath(path, color)
    }

    // Atmosphere + vignette.
    drawRect(Color.Black.copy(alpha = if (palette.isDark) 0.30f else 0.12f))
    drawRect(
        Brush.radialGradient(
            colors = listOf(Color.Transparent, Color.Black.copy(alpha = if (palette.isDark) 0.55f else 0.20f)),
            center = Offset(w / 2f, h / 2f),
            radius = maxOf(w, h) * 0.75f
        )
    )
}

/** Wrapper form: a Box that paints the backdrop behind [content]. */
@Composable
fun WojoBackdrop(
    modifier: Modifier = Modifier,
    artwork: ImageBitmap? = null,
    contentAlignment: Alignment = Alignment.TopStart,
    content: @Composable BoxScope.() -> Unit
) {
    Box(modifier.fillMaxSize()) {
        Canvas(Modifier.fillMaxSize()) { drawWojoBackdrop(artwork) }
        Box(Modifier.fillMaxSize(), contentAlignment = contentAlignment, content = content)
    }
}

/** Modifier form, for screens that keep their own root layout. */
@Composable
fun Modifier.wojoBackdrop(artwork: ImageBitmap? = null): Modifier {
    return this.drawBehind { drawWojoBackdrop(artwork) }
}
