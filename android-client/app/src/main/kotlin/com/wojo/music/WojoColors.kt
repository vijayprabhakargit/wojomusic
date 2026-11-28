package com.wojo.music

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/**
 * Wojo Music palette — "old money": cream / camel-brown / dusty rose / brass,
 * with muted burgundy + sage. Mirrors the web design system (client/src/index.css).
 */
object WojoColors {
    // Surfaces (warm espresso)
    val DarkBackground = Color(0xFF1B1714)
    val DarkSurface = Color(0xFF241E19)
    val SurfaceVariant = Color(0xFF2E2620)
    val Border = Color(0x1FF4ECE0)

    // Accents
    val Accent = Color(0xFFC99A8C)      // dusty rose
    val AccentStrong = Color(0xFFB37D6E)
    val AccentDim = Color(0xFFA66E60)
    val AccentInk = Color(0xFF241A16)   // text on accent
    val Brown = Color(0xFFA67B5B)       // camel
    val Gold = Color(0xFFC2A878)        // brass
    val Burgundy = Color(0xFF8C4A56)
    val Cream = Color(0xFFF3EADB)

    // Text
    val TextPrimary = Color(0xFFF3EADB)
    val TextSecondary = Color(0xFFC6B7A4)
    val TextMuted = Color(0xFF8E8072)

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
