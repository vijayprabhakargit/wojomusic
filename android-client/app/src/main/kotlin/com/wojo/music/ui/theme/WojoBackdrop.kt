package com.wojo.music.ui.theme

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.wojo.music.WojoColors

/**
 * Full-screen backdrop behind every screen:
 *   1. the theme's landscape scene (see [drawThemeScene]) — this is the
 *      "default wallpaper" the web client has, drawn for phones,
 *   2. the current song's artwork, softly blurred underneath it, when available,
 *   3. a readability overlay and a vignette.
 *
 * Only a light blur is applied, so the scenery stays recognisable while the
 * glass panels on top read as frosted (they blur their own copy of the scene —
 * see [WojoGlass]).
 */
private fun DrawScope.drawBackdrop(palette: com.wojo.music.theme.WojoPalette, artwork: ImageBitmap?) {
    drawThemeScene(palette)

    if (artwork != null) {
        // Tiny source drawn large: already a cheap blur. Stretched to fill, as it
        // is only a colour wash.
        drawImage(
            image = artwork,
            srcOffset = IntOffset.Zero,
            srcSize = IntSize(artwork.width, artwork.height),
            dstOffset = IntOffset.Zero,
            dstSize = IntSize(size.width.toInt(), size.height.toInt()),
            alpha = 0.5f,
            filterQuality = FilterQuality.Low
        )
    }

    drawAtmosphere(palette)
}

/** Wrapper form: a Box that paints the backdrop behind [content]. */
@Composable
fun WojoBackdrop(
    modifier: Modifier = Modifier,
    artwork: ImageBitmap? = null,
    contentAlignment: Alignment = Alignment.TopStart,
    content: @Composable BoxScope.() -> Unit
) {
    val palette = WojoColors.palette

    Box(modifier.fillMaxSize()) {
        Canvas(Modifier.fillMaxSize().blur(2.dp)) { drawBackdrop(palette, artwork) }
        Box(Modifier.fillMaxSize(), contentAlignment = contentAlignment, content = content)
    }
}

/** Modifier form, for screens that keep their own root layout. */
@Composable
fun Modifier.wojoBackdrop(artwork: ImageBitmap? = null): Modifier {
    val palette = WojoColors.palette
    return this.drawBehind { drawBackdrop(palette, artwork) }
}
