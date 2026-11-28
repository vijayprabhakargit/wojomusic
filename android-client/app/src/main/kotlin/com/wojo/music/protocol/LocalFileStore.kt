package com.wojo.music.protocol

import android.net.Uri
import java.util.concurrent.ConcurrentHashMap

/**
 * In-memory store of the local files this device has selected for "Local Play",
 * keyed by fingerprint. ExoPlayer plays the content:// URI directly.
 */
object LocalFileStore {
    private val files = ConcurrentHashMap<String, Uri>()

    fun put(mediaKey: String, uri: Uri) {
        if (mediaKey.isNotBlank()) files[mediaKey] = uri
    }

    fun get(mediaKey: String?): Uri? =
        if (mediaKey.isNullOrBlank()) null else files[mediaKey]

    fun has(mediaKey: String?): Boolean =
        !mediaKey.isNullOrBlank() && files.containsKey(mediaKey)
}
