package com.wojo.music.ui.theme

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.wojo.music.WojoColors

/**
 * Theme-aware Wojo cat logo, drawn on a Canvas so it recolours with the palette.
 *
 * The tile and face stay deliberately contrasting on every theme (dark tile,
 * light fur, dark ink, plus a dark rim) so the kitten's features stay readable
 * whether the theme is dark or light (e.g. Champagne); a strong gold accent ties
 * it to the brand. Mirrors `client/src/components/CatLogo.jsx`.
 */
@Composable
fun CatLogo(size: Dp = 64.dp, modifier: Modifier = Modifier) {
    val p = WojoColors.palette

    Canvas(modifier.size(size)) {
        val u = this.size.minDimension / 64f
        val fur = p.logoFur
        val accent = p.logoAccent
        val band = p.logoBand
        val ink = p.logoInk
        val line = Color.Black.copy(alpha = 0.45f)
        val rim = Color.White.copy(alpha = 0.18f)

        fun build(block: Path.() -> Unit): Path = Path().apply(block)

        // Tile + rim
        drawRoundRect(color = p.logoBg, size = Size(64f * u, 64f * u), cornerRadius = CornerRadius(16f * u, 16f * u))
        drawRoundRect(
            color = rim,
            topLeft = Offset(0.75f * u, 0.75f * u),
            size = Size(62.5f * u, 62.5f * u),
            cornerRadius = CornerRadius(15.25f * u, 15.25f * u),
            style = Stroke(width = 1.5f * u)
        )

        // Ears (outlined)
        drawPath(build { moveTo(15f * u, 24f * u); lineTo(11f * u, 7f * u); lineTo(28f * u, 18f * u); close() }, fur, style = Stroke(width = 1.2f * u))
        drawPath(build { moveTo(49f * u, 24f * u); lineTo(53f * u, 7f * u); lineTo(36f * u, 18f * u); close() }, fur, style = Stroke(width = 1.2f * u))
        drawPath(build { moveTo(15f * u, 24f * u); lineTo(11f * u, 7f * u); lineTo(28f * u, 18f * u); close() }, fur)
        drawPath(build { moveTo(49f * u, 24f * u); lineTo(53f * u, 7f * u); lineTo(36f * u, 18f * u); close() }, fur)
        drawPath(build { moveTo(17.2f * u, 21f * u); lineTo(14.6f * u, 11.8f * u); lineTo(25f * u, 18.6f * u); close() }, accent)
        drawPath(build { moveTo(46.8f * u, 21f * u); lineTo(49.4f * u, 11.8f * u); lineTo(39f * u, 18.6f * u); close() }, accent)

        // Head (outlined) + gloss
        val headTopLeft = Offset(11f * u, 18f * u)
        val headSize = Size(42f * u, 38f * u)
        drawOval(color = fur, topLeft = headTopLeft, size = headSize)
        drawOval(color = line, topLeft = headTopLeft, size = headSize, style = Stroke(width = 1.2f * u))
        drawOval(color = Color.White.copy(alpha = 0.18f), topLeft = Offset(16f * u, 21f * u), size = Size(20f * u, 12f * u))

        // Headphone band
        val bandPath = build {
            moveTo(11f * u, 35f * u)
            cubicTo(11f * u, 14f * u, 53f * u, 14f * u, 53f * u, 35f * u)
        }
        drawPath(bandPath, color = band, style = Stroke(width = 5f * u, cap = StrokeCap.Round))
        drawPath(bandPath, color = Color.White.copy(alpha = 0.22f), style = Stroke(width = 1.4f * u, cap = StrokeCap.Round))

        // Ear cups
        drawOval(color = accent, topLeft = Offset(6f * u, 28f * u), size = Size(11f * u, 18f * u))
        drawOval(color = accent, topLeft = Offset(47f * u, 28f * u), size = Size(11f * u, 18f * u))
        drawOval(color = line, topLeft = Offset(6f * u, 28f * u), size = Size(11f * u, 18f * u), style = Stroke(width = 1.1f * u))
        drawOval(color = line, topLeft = Offset(47f * u, 28f * u), size = Size(11f * u, 18f * u), style = Stroke(width = 1.1f * u))

        // Eyes + glints
        drawCircle(color = ink, radius = 3.3f * u, center = Offset(24.5f * u, 38f * u))
        drawCircle(color = ink, radius = 3.3f * u, center = Offset(39.5f * u, 38f * u))
        drawCircle(color = Color.White, radius = 1.1f * u, center = Offset(25.7f * u, 36.7f * u))
        drawCircle(color = Color.White, radius = 1.1f * u, center = Offset(40.7f * u, 36.7f * u))

        // Nose + mouth
        drawPath(build { moveTo(32f * u, 42.5f * u); lineTo(29.6f * u, 44.6f * u); lineTo(34.4f * u, 44.6f * u); close() }, accent)
        val mouth = build {
            moveTo(32f * u, 44.6f * u); lineTo(32f * u, 46.6f * u)
            moveTo(32f * u, 46.6f * u); quadraticBezierTo(29.5f * u, 48.8f * u, 27.5f * u, 46.6f * u)
            moveTo(32f * u, 46.6f * u); quadraticBezierTo(34.5f * u, 48.8f * u, 36.5f * u, 46.6f * u)
        }
        drawPath(mouth, color = ink, style = Stroke(width = 1.3f * u, cap = StrokeCap.Round))

        // Whiskers
        val whiskers = build {
            moveTo(17f * u, 49f * u); lineTo(8f * u, 47f * u)
            moveTo(18f * u, 52f * u); lineTo(9f * u, 53f * u)
            moveTo(47f * u, 49f * u); lineTo(56f * u, 47f * u)
            moveTo(46f * u, 52f * u); lineTo(55f * u, 53f * u)
        }
        drawPath(whiskers, color = band, style = Stroke(width = 1.2f * u, cap = StrokeCap.Round))
    }
}
