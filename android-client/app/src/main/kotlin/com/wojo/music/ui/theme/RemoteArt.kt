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
 * Remember a heavily downscaled bitmap for a song's artwork. Decoding at 1/16
 * scale keeps it cheap and yields a soft blur when drawn up, so the backdrop
 * reads as frosted art rather than a sharp photo.
 */
@Composable
fun rememberSongArtwork(song: Song?): ImageBitmap? {
    val url = songArtworkUrl(song)
    var image by remember(url) { mutableStateOf(url?.let { artCache[it] }) }

    LaunchedEffect(url) {
        if (url == null) {
            image = null
            return@LaunchedEffect
        }
        if (artCache.containsKey(url)) {
            image = artCache[url]
            return@LaunchedEffect
        }
        val bmp = withContext(Dispatchers.IO) {
            try {
                val conn = URL(url).openConnection()
                conn.connectTimeout = 5000
                conn.readTimeout = 5000
                val opts = BitmapFactory.Options().apply { inSampleSize = 16 }
                BitmapFactory.decodeStream(conn.getInputStream(), null, opts)?.asImageBitmap()
            } catch (e: Exception) {
                null
            }
        }
        artCache[url] = bmp
        image = bmp
    }

    return image
}
