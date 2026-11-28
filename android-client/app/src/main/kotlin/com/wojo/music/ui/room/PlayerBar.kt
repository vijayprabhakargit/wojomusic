package com.wojo.music.ui.room

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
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
import com.wojo.music.protocol.Song

@Composable
fun PlayerBar(
    currentSong: Song?,
    localPosition: Float,
    duration: Float,
    isPlaying: Boolean,
    canControl: Boolean,
    role: String?,
    formatTime: (Float) -> String,
    onPlay: () -> Unit,
    onPause: () -> Unit,
    onNext: () -> Unit,
    onPrev: () -> Unit,
    onSeek: (Float) -> Unit
) {
    val hasSong = currentSong != null
    val maxDuration = if (duration > 0f) duration else 0f

    var scrubbing by remember { mutableStateOf(false) }
    var scrubValue by remember { mutableStateOf(0f) }
    val shownPosition = if (scrubbing) scrubValue else localPosition
    val sliderValue = shownPosition.coerceIn(0f, if (maxDuration > 0f) maxDuration else 0f)

    // "Aero" surface: a soft glass panel with a lighter sheen at the top.
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(24.dp))
            .background(
                Brush.verticalGradient(
                    listOf(
                        WojoColors.SurfaceVariant.copy(alpha = 0.92f),
                        WojoColors.DarkSurface.copy(alpha = 0.96f)
                    )
                )
            )
            .border(1.dp, WojoColors.Border, RoundedCornerShape(24.dp))
    ) {
        // Top sheen
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(56.dp)
                .background(
                    Brush.verticalGradient(
                        listOf(Color.White.copy(alpha = 0.06f), Color.Transparent)
                    )
                )
        )

        Column(modifier = Modifier.padding(14.dp)) {
            // ── Artwork + now playing ──
            Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(46.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(Brush.linearGradient(listOf(WojoColors.Accent, WojoColors.Gold, WojoColors.Brown))),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = currentSong?.title?.trim()?.take(1)?.uppercase() ?: "♪",
                        color = WojoColors.AccentInk,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold
                    )
                }

                Spacer(modifier = Modifier.width(12.dp))

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = currentSong?.title ?: "No track playing",
                        color = if (hasSong) WojoColors.TextPrimary else WojoColors.TextSecondary,
                        fontSize = 15.sp,
                        fontWeight = if (hasSong) FontWeight.SemiBold else FontWeight.Normal,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    if (hasSong) {
                        Text(
                            text = "added by ${currentSong?.addedBy ?: ""}",
                            color = WojoColors.TextSecondary,
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(8.dp)
                            .clip(CircleShape)
                            .background(if (isPlaying) WojoColors.Success else WojoColors.TextMuted)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = if (isPlaying) "Playing" else if (hasSong) "Paused" else "Ready",
                        color = WojoColors.TextSecondary,
                        fontSize = 11.sp
                    )
                    if (!role.isNullOrBlank()) {
                        Spacer(modifier = Modifier.width(8.dp))
                        Surface(shape = RoundedCornerShape(50), color = roleColor(role).copy(alpha = 0.18f)) {
                            Text(
                                role,
                                color = roleColor(role),
                                fontSize = 9.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            // ── Transport ──
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                TextButton(onClick = onPrev, enabled = canControl && hasSong) {
                    Text("⏮", fontSize = 22.sp, color = if (canControl && hasSong) WojoColors.TextPrimary else WojoColors.TextMuted)
                }
                Spacer(modifier = Modifier.width(10.dp))
                Box(
                    modifier = Modifier
                        .size(58.dp)
                        .clip(CircleShape)
                        .background(
                            if (canControl && hasSong)
                                Brush.linearGradient(listOf(WojoColors.Accent, WojoColors.AccentStrong))
                            else Brush.linearGradient(listOf(WojoColors.SurfaceVariant, WojoColors.SurfaceVariant))
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    TextButton(onClick = { if (isPlaying) onPause() else onPlay() }, enabled = canControl && hasSong) {
                        Text(if (isPlaying) "⏸" else "▶", fontSize = 24.sp, color = WojoColors.AccentInk)
                    }
                }
                Spacer(modifier = Modifier.width(10.dp))
                TextButton(onClick = onNext, enabled = canControl && hasSong) {
                    Text("⏭", fontSize = 22.sp, color = if (canControl && hasSong) WojoColors.TextPrimary else WojoColors.TextMuted)
                }
            }

            // ── Seek ──
            Slider(
                value = sliderValue,
                onValueChange = {
                    scrubbing = true
                    scrubValue = it
                },
                onValueChangeFinished = {
                    scrubbing = false
                    if (canControl) onSeek(scrubValue)
                },
                valueRange = 0f..(if (maxDuration > 0f) maxDuration else 1f),
                enabled = canControl && maxDuration > 0f,
                colors = SliderDefaults.colors(
                    thumbColor = WojoColors.Cream,
                    activeTrackColor = WojoColors.Accent,
                    inactiveTrackColor = WojoColors.SurfaceVariant,
                    disabledThumbColor = WojoColors.TextMuted,
                    disabledActiveTrackColor = WojoColors.TextMuted,
                    disabledInactiveTrackColor = WojoColors.SurfaceVariant
                )
            )

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(formatTime(shownPosition), color = WojoColors.TextSecondary, fontSize = 10.sp)
                Text(formatTime(duration), color = WojoColors.TextSecondary, fontSize = 10.sp)
            }
        }
    }
}

private fun roleColor(role: String) = when (role) {
    "admin" -> WojoColors.Accent
    "moderator" -> WojoColors.Gold
    else -> WojoColors.TextSecondary
}
