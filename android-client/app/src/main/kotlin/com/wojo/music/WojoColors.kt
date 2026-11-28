package com.wojo.music

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.wojo.music.theme.WallBlob
import com.wojo.music.theme.WojoPalette
import com.wojo.music.theme.WojoThemes

/**
 * Live colour tokens.
 *
 * The active theme is held in [palette] as snapshot state, so every `WojoColors.X`
 * read (all existing call sites keep working unchanged) recomposes when the theme
 * changes. Swap themes with [select]; the choice is persisted by MainActivity.
 *
 * Default theme is Midnight Aero, matching the web client.
 */
object WojoColors {

    /** The active palette. Mutating this re-themes the whole app. */
    var palette: WojoPalette by mutableStateOf(WojoThemes.default)

    val themeId: String get() = palette.id
    val isDark: Boolean get() = palette.isDark

    fun select(id: String?) {
        palette = WojoThemes.byId(id)
    }

    // Surfaces
    val DarkBackground get() = palette.bg

    /**
     * Panel / sheet glass tint. Kept translucent (not the raw palette value) so
     * the wallpaper scenery shows through every surface, like the web client.
     */
    val DarkSurface get() = palette.bg2.copy(alpha = if (palette.isDark) 0.46f else 0.60f)

    val SurfaceVariant get() = palette.bg3
    val Border get() = palette.border

    // Aero glass helpers
    val GlassBorder get() = palette.border
    val GlassSheen get() = if (palette.isDark) Color.White.copy(alpha = 0.10f) else Color.White.copy(alpha = 0.60f)
    val WallpaperBlobs: List<WallBlob> get() = palette.wallpaper

    // Accent
    val Accent get() = palette.accent
    val AccentStrong get() = palette.accentStrong
    val AccentDim get() = palette.accentDim
    val AccentInk get() = palette.accentInk

    // Text
    val TextPrimary get() = palette.textPrimary
    val TextSecondary get() = palette.textSecondary
    val TextMuted get() = palette.textMuted

    // Status
    val Danger get() = palette.danger
    val Success get() = palette.success

    // Extra accents
    val Brown get() = palette.brown
    val Gold get() = palette.gold
    val Burgundy get() = palette.burgundy
    val Cream get() = palette.cream

    // Logo
    val LogoBg get() = palette.logoBg
    val LogoFur get() = palette.logoFur
    val LogoAccent get() = palette.logoAccent
    val LogoBand get() = palette.logoBand
    val LogoInk get() = palette.logoInk

    /** Material colour scheme derived from the active palette. */
    val colorScheme get() = if (palette.isDark) {
        darkColorScheme(
            primary = palette.accent,
            onPrimary = palette.accentInk,
            secondary = palette.brown,
            onSecondary = palette.bg,
            tertiary = palette.gold,
            background = palette.bg,
            onBackground = palette.textPrimary,
            surface = palette.bg2,
            onSurface = palette.textPrimary,
            surfaceVariant = palette.bg3,
            onSurfaceVariant = palette.textSecondary,
            outline = palette.border,
            error = palette.danger,
            onError = palette.bg,
        )
    } else {
        lightColorScheme(
            primary = palette.accent,
            onPrimary = palette.accentInk,
            secondary = palette.brown,
            onSecondary = palette.bg2,
            tertiary = palette.gold,
            background = palette.bg,
            onBackground = palette.textPrimary,
            surface = palette.bg2,
            onSurface = palette.textPrimary,
            surfaceVariant = palette.bg3,
            onSurfaceVariant = palette.textSecondary,
            outline = palette.border,
            error = palette.danger,
            onError = palette.bg2,
        )
    }

    val shapes = Shapes(
        extraSmall = RoundedCornerShape(8.dp),
        small = RoundedCornerShape(12.dp),
        medium = RoundedCornerShape(16.dp),
        large = RoundedCornerShape(22.dp),
        extraLarge = RoundedCornerShape(28.dp),
    )
}
