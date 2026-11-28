package com.wojo.music.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wojo.music.WojoColors
import com.wojo.music.theme.WojoPalette
import com.wojo.music.theme.WojoThemes

/**
 * Instant-apply theme chooser: a 2-column grid of swatches (preview gradient +
 * the three accent dots), matching the web `ThemePicker`. Selecting a theme
 * re-skins the whole app immediately.
 */
@Composable
fun ThemePicker(modifier: Modifier = Modifier) {
    val current = WojoColors.themeId

    Column(modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        WojoThemes.all.chunked(2).forEach { row ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                row.forEach { theme ->
                    ThemeSwatch(
                        theme = theme,
                        selected = theme.id == current,
                        modifier = Modifier.weight(1f)
                    ) { WojoColors.select(theme.id) }
                }
                if (row.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

@Composable
private fun ThemeSwatch(
    theme: WojoPalette,
    selected: Boolean,
    modifier: Modifier,
    onClick: () -> Unit
) {
    Column(
        modifier
            .clip(RoundedCornerShape(14.dp))
            .background(if (selected) theme.accent.copy(alpha = 0.20f) else WojoColors.DarkSurface)
            .border(
                width = 1.dp,
                color = if (selected) theme.accent else WojoColors.Border,
                shape = RoundedCornerShape(14.dp)
            )
            .clickable { onClick() }
            .padding(8.dp)
    ) {
        Box(
            Modifier
                .fillMaxWidth()
                .height(38.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Brush.linearGradient(listOf(theme.bg3, theme.bg)))
        ) {
            Row(
                Modifier
                    .align(Alignment.BottomEnd)
                    .padding(6.dp),
                horizontalArrangement = Arrangement.spacedBy(3.dp)
            ) {
                theme.dots.take(3).forEach { dot ->
                    Box(
                        Modifier
                            .size(10.dp)
                            .clip(CircleShape)
                            .background(dot)
                            .border(1.dp, Color.White.copy(alpha = 0.55f), CircleShape)
                    )
                }
            }
        }

        Spacer(Modifier.height(6.dp))

        Text(
            theme.label,
            color = WojoColors.TextPrimary,
            fontSize = 11.sp,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

/** The picker, wrapped in a dialog. Used from the landing page and the room. */
@Composable
fun ThemeDialog(onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Done", color = WojoColors.Accent) }
        },
        title = {
            Text(
                "Choose your look",
                color = WojoColors.TextPrimary,
                fontWeight = FontWeight.Bold
            )
        },
        text = { ThemePicker() },
        containerColor = WojoColors.SurfaceVariant
    )
}

/**
 * Small palette icon button that opens the theme dialog. Dropped into the
 * landing page and the room top bar (Android keeps the app-wide emoji icon
 * language).
 */
@Composable
fun ThemeButton(modifier: Modifier = Modifier) {
    var open by remember { mutableStateOf(false) }

    Surface(
        modifier = modifier.size(42.dp).clickable { open = true },
        shape = CircleShape,
        color = WojoColors.DarkSurface,
        border = BorderStroke(1.dp, WojoColors.Border)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Text("🎨", fontSize = 18.sp)
        }
    }

    if (open) ThemeDialog(onDismiss = { open = false })
}

