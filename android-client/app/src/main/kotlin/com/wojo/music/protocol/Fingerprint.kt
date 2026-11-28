package com.wojo.music.protocol

import android.content.Context
import android.net.Uri
import java.nio.ByteBuffer
import java.security.MessageDigest

/**
 * Content fingerprint for "Local Play". Two peers who select the same file must
 * compute the SAME key, so this is mirrored byte-for-byte on the web client
 * (client/src/utils/fingerprint.js):
 *   sha256("wojo-local-v1|" + uint64be(size) + first<=1MB + last<=1MB)
 */
object Fingerprint {
    private const val CHUNK = 1024L * 1024L
    private val PREFIX = "wojo-local-v1|".toByteArray(Charsets.UTF_8)

    fun of(context: Context, uri: Uri): String? {
        val resolver = context.contentResolver
        val size = try {
            resolver.openAssetFileDescriptor(uri, "r")?.use { it.length } ?: return null
        } catch (e: Exception) {
            return null
        }
        if (size < 0) return null

        val headLen = minOf(size, CHUNK).toInt()
        val tailStart = maxOf(0L, size - CHUNK)
        val tailLen = (size - tailStart).toInt()

        val md = MessageDigest.getInstance("SHA-256")
        md.update(PREFIX)
        // big-endian uint64, matching JS
        md.update(ByteBuffer.allocate(8).putLong(size).array())

        resolver.openInputStream(uri)?.use { input ->
            val head = ByteArray(headLen)
            var read = 0
            while (read < headLen) {
                val r = input.read(head, read, headLen - read)
                if (r < 0) break
                read += r
            }
            md.update(head, 0, read)
        } ?: return null

        resolver.openInputStream(uri)?.use { input ->
            var skipped = 0L
            while (skipped < tailStart) {
                val s = input.skip(tailStart - skipped)
                if (s <= 0) break
                skipped += s
            }
            val tail = ByteArray(tailLen)
            var read = 0
            while (read < tailLen) {
                val r = input.read(tail, read, tailLen - read)
                if (r < 0) break
                read += r
            }
            md.update(tail, 0, read)
        } ?: return null

        return md.digest().joinToString("") { "%02x".format(it.toInt() and 0xff) }
    }
}
