package com.wojo.music

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/**
 * Wojo Music palette — default theme "Warm Mocha"
 * (#1F1B16 base · #8B5E3C brown · #D4A373 tan · #F8F1E7 cream), Aero glass feel.
 * Mirrors the web default in client/src/index.css. Multi-theme switching on
 * Android is parked (IMPLEMENTATION_PLAN Section 23).
 */
object WojoColors {
    // Surfaces (solid dark neutral)
    val DarkBackground = Color(0xFF1F1B16)
    val DarkSurface = Color(0xFF272119)
    val SurfaceVariant = Color(0xFF312821)
    val Border = Color(0x24FFFFFF)      // thin white ~14%

    // Accents
    val Accent = Color(0xFFD4A373)      // warm tan
    val AccentStrong = Color(0xFFC08A55)
    val AccentDim = Color(0xFFB07C4B)
    val AccentInk = Color(0xFF2A1F14)   // text on accent
    val Brown = Color(0xFF8B5E3C)
    val Gold = Color(0xFFE0B584)
    val Burgundy = Color(0xFF9A4E48)
    val Cream = Color(0xFFF8F1E7)

    // Text
    val TextPrimary = Color(0xFFF8F1E7)
    val TextSecondary = Color(0xFFC9BBA8)
    val TextMuted = Color(0xFF93836F)

    // Status
    val Danger = Color(0xFFC97C6A)
    val Success = Color(0xFF8FA87A)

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
        large = RoundedCornerShape(22.dp),
        extraLarge = RoundedCornerShape(28.dp),
    )
}
