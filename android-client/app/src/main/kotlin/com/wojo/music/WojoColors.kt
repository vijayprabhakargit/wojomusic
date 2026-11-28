package com.wojo.music

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/**
 * Wojo Music palette — default theme "Sage & Brass" (old money: ivory / sage /
 * brass). Mirrors the web default in client/src/index.css. Multi-theme switching
 * on Android is planned (IMPLEMENTATION_PLAN Section 23).
 */
object WojoColors {
    // Surfaces (deep olive-charcoal)
    val DarkBackground = Color(0xFF191A15)
    val DarkSurface = Color(0xFF21231B)
    val SurfaceVariant = Color(0xFF2B2E23)
    val Border = Color(0x1FEEECE0)

    // Accents
    val Accent = Color(0xFF93A97E)      // sage
    val AccentStrong = Color(0xFF77915D)
    val AccentDim = Color(0xFF6E8757)
    val AccentInk = Color(0xFF171A10)   // text on accent
    val Brown = Color(0xFFA98B5F)       // camel
    val Gold = Color(0xFFC6A96B)        // brass
    val Burgundy = Color(0xFF8C4A56)
    val Cream = Color(0xFFEFEDDF)

    // Text
    val TextPrimary = Color(0xFFEFEDDF)
    val TextSecondary = Color(0xFFBEBCA8)
    val TextMuted = Color(0xFF87866F)

    // Status
    val Danger = Color(0xFFC1736A)
    val Success = Color(0xFF8AA277)

    val darkColorScheme = darkColorScheme(
        primary = Accent,
        onPrimary = AccentInk,
        secondary = Brown,
        onSecondary = DarkBackground,
        tertiary = Gold,
        background = DarkBackground,
        onBackground = TextPrimary,
        surface = DarkSurface,
        onSurface = TextPrimary,
        surfaceVariant = SurfaceVariant,
        onSurfaceVariant = TextSecondary,
        outline = Border,
        error = Danger,
        onError = DarkBackground,
    )

    val shapes = Shapes(
        extraSmall = RoundedCornerShape(8.dp),
        small = RoundedCornerShape(12.dp),
        medium = RoundedCornerShape(16.dp),
        large = RoundedCornerShape(24.dp),
        extraLarge = RoundedCornerShape(28.dp),
    )
}
