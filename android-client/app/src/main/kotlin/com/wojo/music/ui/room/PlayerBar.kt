package com.wojo.music.ui.room

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.VolumeDown
import androidx.compose.material.icons.automirrored.rounded.VolumeOff
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.Bedtime
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Repeat
import androidx.compose.material.icons.rounded.RepeatOne
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.wojo.music.WojoColors
import com.wojo.music.protocol.SleepTimer
import com.wojo.music.protocol.Song
import com.wojo.music.ui.theme.WojoGlass
import com.wojo.music.ui.theme.rememberSongArtwork
import kotlinx.coroutines.delay

/**
 * The Aero player card: album art, now-playing text, an accent-filled circular
 * play button with a soft glow, outline transport icons and the shuffle /
 * repeat / volume row — modelled on the reference concept cards.
 */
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
    onSeek: (Float) -> Unit,
    volume: Float,
    onVolumeChange: (Float) -> Unit,
    shuffle: Boolean,
    onToggleShuffle: () -> Unit,
    repeatMode: String,
    onCycleRepeat: () -> Unit,
    sleep: SleepTimer? = null,
    sleepError: String? = null,
    onSetSleepMinutes: (Int) -> Unit = {},
    onSetSleepAt: (Float) -> Unit = {},
    onCancelSleep: () -> Unit = {},
    onClearSleepError: () -> Unit = {}
) {
    val hasSong = currentSong != null
    val maxDuration = if (duration > 0f) duration else 0f
    val enabled = canControl && hasSong
    val artwork = rememberSongArtwork(currentSong, sampleSize = 1)

    var scrubbing by remember { mutableStateOf(false) }
    var scrubValue by remember { mutableStateOf(0f) }
    val shownPosition = if (scrubbing) scrubValue else localPosition
    val sliderValue = shownPosition.coerceIn(0f, if (maxDuration > 0f) maxDuration else 0f)

    val volumeIcon: ImageVector = when {
        volume <= 0.01f -> Icons.AutoMirrored.Rounded.VolumeOff
        volume < 0.5f -> Icons.AutoMirrored.Rounded.VolumeDown
        else -> Icons.AutoMirrored.Rounded.VolumeUp
    }

    // ── Sleep timer / stop-at ──
    var sleepMenuOpen by remember { mutableStateOf(false) }
    var showSleepAtDialog by remember { mutableStateOf(false) }
    var nowMs by remember { mutableStateOf(System.currentTimeMillis()) }

    // Tick once a second while a timer is armed so the countdown stays live.
    LaunchedEffect(sleep?.stopAt) {
        if (sleep == null) return@LaunchedEffect
        while (true) {
            nowMs = System.currentTimeMillis()
            delay(1000)
        }
    }

    // Clear a transient error after a few seconds.
    LaunchedEffect(sleepError) {
        if (sleepError != null) {
            delay(4000)
            onClearSleepError()
        }
    }

    val sleepCountdown = if (sleep != null && sleep.stopAt > 0) {
        formatTime(((sleep.stopAt - nowMs) / 1000f).coerceAtLeast(0f))
    } else ""

    WojoGlass(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        tint = 0.50f,
        contentPadding = PaddingValues(14.dp)
    ) {
        Column(Modifier.fillMaxWidth()) {

            // ── Artwork + now playing ──
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(52.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(
                            Brush.linearGradient(
                                listOf(WojoColors.Brown, WojoColors.Accent, WojoColors.Gold)
                            )
                        )
                ) {
                    if (artwork != null) {
                        Image(
                            bitmap = artwork,
                            contentDescription = null,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    } else {
                        Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                            Text(
                                currentSong?.title?.trim()?.take(1)?.uppercase() ?: "♪",
                                color = WojoColors.AccentInk,
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }

                Spacer(Modifier.width(12.dp))

                Column(Modifier.weight(1f)) {
                    Text(
                        currentSong?.title ?: "No track playing",
                        color = if (hasSong) WojoColors.TextPrimary else WojoColors.TextSecondary,
                        fontSize = 15.sp,
                        fontWeight = if (hasSong) FontWeight.SemiBold else FontWeight.Normal,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = if (hasSong) "added by ${currentSong?.addedBy ?: ""}" else "Add a song to start",
                        color = WojoColors.TextSecondary,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                Box(
                    modifier = Modifier
                        .size(8.dp)
                        .clip(CircleShape)
                        .background(if (isPlaying) WojoColors.Success else WojoColors.TextMuted)
                )
                if (!role.isNullOrBlank()) {
                    Spacer(Modifier.width(8.dp))
                    Box(
                        Modifier
                            .clip(RoundedCornerShape(50))
                            .background(roleColor(role).copy(alpha = 0.18f))
                            .padding(horizontal = 8.dp, vertical = 2.dp)
                    ) {
                        Text(
                            role,
                            color = roleColor(role),
                            fontSize = 9.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }

            Spacer(Modifier.height(6.dp))

            // ── Transport ──
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onToggleShuffle, enabled = canControl) {
                    Icon(
                        Icons.Rounded.Shuffle,
                        contentDescription = "Shuffle",
                        tint = if (shuffle) WojoColors.Accent else WojoColors.TextSecondary,
                        modifier = Modifier.size(22.dp)
                    )
                }

                IconButton(onClick = onPrev, enabled = enabled) {
                    Icon(
                        Icons.Rounded.SkipPrevious,
                        contentDescription = "Previous",
                        tint = if (enabled) WojoColors.TextPrimary else WojoColors.TextMuted,
                        modifier = Modifier.size(34.dp)
                    )
                }

                Box(
                    modifier = Modifier
                        .size(66.dp)
                        .shadow(
                            elevation = 16.dp,
                            shape = CircleShape,
                            ambientColor = WojoColors.Accent,
                            spotColor = WojoColors.Accent
                        )
                        .clip(CircleShape)
                        .background(if (enabled) WojoColors.Accent else WojoColors.SurfaceVariant)
                        .clickable(enabled = enabled) { if (isPlaying) onPause() else onPlay() },
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                        contentDescription = if (isPlaying) "Pause" else "Play",
                        tint = WojoColors.AccentInk,
                        modifier = Modifier.size(36.dp)
                    )
                }

                IconButton(onClick = onNext, enabled = enabled) {
                    Icon(
                        Icons.Rounded.SkipNext,
                        contentDescription = "Next",
                        tint = if (enabled) WojoColors.TextPrimary else WojoColors.TextMuted,
                        modifier = Modifier.size(34.dp)
                    )
                }

                IconButton(onClick = onCycleRepeat, enabled = canControl) {
                    Icon(
                        if (repeatMode == "one") Icons.Rounded.RepeatOne else Icons.Rounded.Repeat,
                        contentDescription = "Repeat",
                        tint = if (repeatMode != "off") WojoColors.Accent else WojoColors.TextSecondary,
                        modifier = Modifier.size(22.dp)
                    )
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
                    inactiveTrackColor = WojoColors.SurfaceVariant.copy(alpha = 0.6f),
                    disabledThumbColor = WojoColors.TextMuted,
                    disabledActiveTrackColor = WojoColors.TextMuted,
                    disabledInactiveTrackColor = WojoColors.SurfaceVariant.copy(alpha = 0.4f)
                )
            )

            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(formatTime(shownPosition), color = WojoColors.TextSecondary, fontSize = 10.sp)
                Text(formatTime(duration), color = WojoColors.TextSecondary, fontSize = 10.sp)
            }

            // ── Volume ──
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    volumeIcon,
                    contentDescription = "Volume",
                    tint = WojoColors.TextSecondary,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(Modifier.width(8.dp))
                Slider(
                    value = volume,
                    onValueChange = onVolumeChange,
                    valueRange = 0f..1f,
                    modifier = Modifier.weight(1f),
                    colors = SliderDefaults.colors(
                        thumbColor = WojoColors.Cream,
                        activeTrackColor = WojoColors.Accent,
                        inactiveTrackColor = WojoColors.SurfaceVariant.copy(alpha = 0.6f)
                    )
                )
            }

            // ── Sleep timer / stop-at (host only) ──
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box {
                    IconButton(onClick = { sleepMenuOpen = true }, enabled = canControl) {
                        Icon(
                            Icons.Rounded.Bedtime,
                            contentDescription = "Sleep timer",
                            tint = if (sleep != null) WojoColors.Accent else WojoColors.TextSecondary,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    DropdownMenu(
                        expanded = sleepMenuOpen,
                        onDismissRequest = { sleepMenuOpen = false }
                    ) {
                        listOf(5, 15, 30, 60).forEach { mins ->
                            DropdownMenuItem(
                                text = { Text("Sleep in $mins min") },
                                onClick = {
                                    sleepMenuOpen = false
                                    onSetSleepMinutes(mins)
                                }
                            )
                        }
                        DropdownMenuItem(
                            text = { Text("Stop at a time…") },
                            onClick = {
                                sleepMenuOpen = false
                                showSleepAtDialog = true
                            }
                        )
                        if (sleep != null) {
                            DropdownMenuItem(
                                text = { Text("Cancel timer", color = WojoColors.Danger) },
                                onClick = {
                                    sleepMenuOpen = false
                                    onCancelSleep()
                                }
                            )
                        }
                    }
                }

                if (sleep != null) {
                    Text(
                        "Sleep ${if (sleep.mode == "position") "stops at " else "in "}$sleepCountdown",
                        color = WojoColors.Accent,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }

                Spacer(Modifier.weight(1f))

                if (sleep != null) {
                    TextButton(onClick = onCancelSleep, contentPadding = PaddingValues(horizontal = 8.dp)) {
                        Text("Stop timer", color = WojoColors.TextSecondary, fontSize = 11.sp)
                    }
                }
            }

            if (sleepError != null) {
                Text(
                    sleepError,
                    color = WojoColors.Danger,
                    fontSize = 11.sp,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }

    if (showSleepAtDialog) {
        var atText by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showSleepAtDialog = false },
            title = { Text("Stop at a time", color = WojoColors.TextPrimary, fontWeight = FontWeight.Bold) },
            text = {
                Column {
                    Text(
                        "Stop playback at a point inside the current song.",
                        color = WojoColors.TextSecondary,
                        fontSize = 12.sp
                    )
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = atText,
                        onValueChange = { atText = it },
                        singleLine = true,
                        placeholder = { Text("1:30", color = WojoColors.TextMuted) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    val secs = parseTimeInput(atText)
                    if (secs != null && secs > 0f) {
                        showSleepAtDialog = false
                        onSetSleepAt(secs)
                    }
                }) { Text("Set", color = WojoColors.Accent) }
            },
            dismissButton = {
                TextButton(onClick = { showSleepAtDialog = false }) {
                    Text("Cancel", color = WojoColors.TextSecondary)
                }
            },
            containerColor = WojoColors.SurfaceVariant
        )
    }
}

/** Accept "1:30" or "90" and return seconds (or null). */
private fun parseTimeInput(value: String): Float? {
    val raw = value.trim()
    if (raw.isEmpty()) return null
    return if (raw.contains(':')) {
        val parts = raw.split(':')
        val mins = parts.getOrNull(0)?.trim()?.toFloatOrNull()
        val secs = parts.getOrNull(1)?.trim()?.toFloatOrNull()
        if (mins == null || secs == null) null else mins * 60f + secs
    } else {
        raw.toFloatOrNull()
    }
}

private fun roleColor(role: String) = when (role) {
    "admin" -> WojoColors.Accent
    "moderator" -> WojoColors.Gold
    else -> WojoColors.TextSecondary
}
