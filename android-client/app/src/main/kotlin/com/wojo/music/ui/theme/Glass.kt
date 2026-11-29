package com.wojo.music.ui.theme

import android.os.Build
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.unit.dp
import com.wojo.music.WojoColors

/** Modifier.blur needs API 31+; below that it is a silent no-op. */
private val BLUR_OK = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S

/**
 * A frosted Aero glass surface: the theme's scenery, blurred, behind a tint, a
 * 1px light border and a top sheen — the Android counterpart of the web `.aero`.
 *
 * Compose cannot blur the *backdrop*, so the card blurs its own copy of the
 * scenery instead: heavy blur leaves only soft colour, which is what makes the
 * surfaces read as frosted glass. Below API 31 (where `Modifier.blur` does
 * nothing) soft gradients stand in so a card never shows a sharp little
 * landscape.
 *
 * IMPORTANT (layout): the [content] is the only child that participates in
 * sizing; every decoration uses `matchParentSize()` so it follows the content.
 * If everything used `matchParentSize()` the box would measure to zero height
 * and clip all of its content away.
 */
@Composable
fun WojoGlass(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(22.dp),
    tint: Float = 0.52f,
    contentPadding: PaddingValues = PaddingValues(0.dp),
    content: @Composable BoxScope.() -> Unit
) {
    val palette = WojoColors.palette

    Box(modifier.clip(shape)) {
        // 1. Frosted backdrop (blurred scenery, or a soft stand-in)
        Box(
            Modifier
                .matchParentSize()
                .then(if (BLUR_OK) Modifier.blur(30.dp) else Modifier)
        ) {
            Canvas(Modifier.matchParentSize()) {
                if (BLUR_OK) {
                    drawThemeScene(palette)
                } else {
                    drawRect(palette.bg)
                    listOf(
                        Triple(palette.accent, 0.80f, 0.18f),
                        Triple(palette.brown, 0.14f, 0.88f),
                        Triple(palette.gold, 0.62f, 0.72f)
                    ).forEach { (color, cx, cy) ->
                        val center = Offset(size.width * cx, size.height * cy)
                        val r = size.width * 1.1f
                        drawCircle(
                            Brush.radialGradient(listOf(color.copy(alpha = 0.38f), Color.Transparent), center = center, radius = r),
                            radius = r,
                            center = center
                        )
                    }
                }
            }
        }

        // 2. Tint (keeps the glass readable over any scenery)
        Box(Modifier.matchParentSize().background(palette.bg.copy(alpha = tint)))

        // 3. Top sheen
        Canvas(Modifier.matchParentSize()) {
            drawRect(
                brush = Brush.verticalGradient(
                    colors = listOf(Color.White.copy(alpha = 0.09f), Color.Transparent),
                    startY = 0f,
                    endY = size.height * 0.5f
                ),
                size = Size(size.width, size.height * 0.5f)
            )
        }

        // 4. Hairline border
        Box(Modifier.matchParentSize().border(1.dp, WojoColors.GlassBorder, shape))

        // 5. Content — the only child that drives the measured size.
        Box(Modifier.padding(contentPadding), content = content)
    }
}

/**
 * The surface for an opened pane (Queue / Search / People / Chat / Add Song).
 *
 * Panes must BLOCK what is behind them and hold focus. At the ambient ~0.46
 * glass tint the wallpaper *and* the player bled straight through the pane, so
 * unlike the ambient chrome this surface is near-opaque: a theme-tinted vertical
 * gradient at high alpha, a hairline border and a top sheen.
 */
fun Modifier.wojoPane(
    shape: Shape = RoundedCornerShape(12.dp),
    alpha: Float = 0.94f
): Modifier {
    val palette = WojoColors.palette
    val a = if (palette.isDark) alpha else 0.95f
    return this
        .background(
            Brush.verticalGradient(
                listOf(
                    palette.bg2.copy(alpha = a * 0.97f),
                    palette.bg.copy(alpha = a)
                )
            ),
            shape
        )
        .border(1.dp, WojoColors.GlassBorder, shape)
}
