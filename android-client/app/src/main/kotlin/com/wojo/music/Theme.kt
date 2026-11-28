package com.wojo.music

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable

/**
 * Applies the active Wojo palette (surfaces, accent, text, rounded shapes)
 * across the app. Reads [WojoColors.colorScheme], which is derived from the live
 * palette state, so switching themes re-themes everything instantly.
 */
@Composable
fun WojoTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = WojoColors.colorScheme,
        shapes = WojoColors.shapes,
        content = content
    )
}
