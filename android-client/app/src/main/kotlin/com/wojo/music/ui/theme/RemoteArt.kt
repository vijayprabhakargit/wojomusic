package com.wojo.music.ui.theme

import android.graphics.BitmapFactory
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.wojo.music.protocol.Song
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.URL

/**
 * Artwork URL for a song. Only YouTube songs carry artwork today (the 11-char
 * video id gives us `i.ytimg.com/vi/<id>/hqdefault.jpg`); uploaded/local files
 * have none yet — see IMPLEMENTATION_PLAN Section 25. Mirrors the web
 * `client/src/utils/artwork.js`.
 */
fun songArtworkUrl(song: Song?): String? {
    val id = song?.videoId
    return if (!id.isNullOrBlank()) "https://i.ytimg.com/vi/$id/hqdefault.jpg" else null
}

private val artCache = HashMap<String, ImageBitmap?>()

/**
 * Remember a bitmap for a song's artwork, decoded at 1/[sampleSize] scale.
 *
 *  - `sampleSize = 16` → a tiny, already-soft image: use it as a blurred wash.
 *  - `sampleSize = 1`  → the full thumbnail (480x360): use it as a crisp tile.
 */
@Composable
fun rememberSongArtwork(song: Song?, sampleSize: Int = 16): ImageBitmap? {
    val url = songArtworkUrl(song)
    val key = if (url == null) null else "$url|$sampleSize"
    var image by remember(key) { mutableStateOf(key?.let { artCache[it] }) }

    LaunchedEffect(key) {
        if (url == null || key == null) {
            image = null
            return@LaunchedEffect
        }
        if (artCache.containsKey(key)) {
            image = artCache[key]
            return@LaunchedEffect
        }
        val bmp = withContext(Dispatchers.IO) {
            try {
                val conn = URL(url).openConnection()
                conn.connectTimeout = 5000
                conn.readTimeout = 5000
                val opts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
                BitmapFactory.decodeStream(conn.getInputStream(), null, opts)?.asImageBitmap()
            } catch (e: Exception) {
                null
            }
        }
        artCache[key] = bmp
        image = bmp
    }

    return image
}
