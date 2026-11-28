package com.wojo.music

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/**
 * Wojo Music palette — warm, minimal, tinted (cream / brown / muted purple).
 * Mirrors the web design system in client/src/index.css so both clients match.
 */
object WojoColors {
    // Surfaces
    val DarkBackground = Color(0xFF17141A)
    val DarkSurface = Color(0xFF201C24)
    val SurfaceVariant = Color(0xFF2A2331)
    val Border = Color(0x1FEFE7DC)

    // Accents
    val Accent = Color(0xFFB9A7E6)      // muted purple
    val AccentStrong = Color(0xFF9E88D8)
    val AccentDim = Color(0xFF8A76C4)
    val AccentInk = Color(0xFF1A1424)   // text on accent
    val Brown = Color(0xFFC9A57E)       // camel / brown
    val Cream = Color(0xFFF1E9DE)

    // Text
    val TextPrimary = Color(0xFFF1E9DE)
    val TextSecondary = Color(0xFFB0A395)
    val TextMuted = Color(0xFF7E7264)

    // Status
    val Danger = Color(0xFFE57373)
    val Success = Color(0xFF7FC8A9)

    val darkColorScheme = darkColorScheme(
        primary = Accent,
        onPrimary = AccentInk,
        secondary = Brown,
        onSecondary = DarkBackground,
        tertiary = AccentStrong,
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
