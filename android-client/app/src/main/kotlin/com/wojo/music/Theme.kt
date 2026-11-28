package com.wojo.music

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable

/**
 * Applies the Wojo palette + rounded shapes across the app.
 * (Dark-first, matching the web default.)
 */
@Composable
fun WojoTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = WojoColors.darkColorScheme,
        shapes = WojoColors.shapes,
        content = content
    )
}
