# Wojo Music - Design Document

## 1. Overview

Wojo Music is a real-time synchronized music player where multiple users can join a virtual room, add songs to a shared queue, and listen to music together in perfect sync. The UI uses a warm, minimal, tinted design system (cream / brown / muted purple) with translucent, rounded surfaces — see "Design System" below.

## 2. Design Decisions

### 2.1. No Database Persistence

**Decision**: In-memory storage only.

**Rationale**: Rooms are ephemeral - they exist only while participants are connected. When the last participant leaves, the room and all its data are destroyed. This eliminates the need for database setup, migration management, and persistence concerns on free-tier hosting.

**Implications**:
- Room IDs are generated and valid only for the session lifetime
- Queue state, chat history, and playback position are lost when room is empty
- Server restart clears all rooms
- File cleanup is coupled with room deletion

### 2.2. File Size Limit: 100MB (streamed)

**Decision**: Maximum 100MB per uploaded audio file by default (`MAX_UPLOAD_MB`, configurable).

**Rationale**: Based on Render free tier constraints (512MB RAM, 0.1 CPU, 5GB outbound bandwidth/month, ephemeral disk):
- Uploads are **streamed to disk** via `POST /api/upload` (multipart), so the whole file is never buffered in memory; the limit protects the ephemeral disk rather than the heap
- The previous 30MB cap (and single-shot Socket.IO upload) forced mobile clients to hold the entire file in memory and send it in one message, which exceeded the Engine.IO heartbeat window and dropped the connection mid-upload
- Very large files (e.g. 500MB audiobooks) are not suitable for the free tier's ephemeral disk and 5GB/month bandwidth; those should use object storage (Cloudflare R2 / Backblaze B2)

### 2.3. Browser-based Upload, Server-side Streaming

**Decision**: Files are uploaded from browser → server storage → streamed to all clients.

**Rationale**:
- All participants need access to the same audio file regardless of their device/location
- Server acts as a central source of truth for audio data
- Enables pre-fetching (download next song while current plays)
- Avoids P2P complexity and NAT traversal issues

### 2.4. Google Drive: Public Links Only

**Decision**: Use public shareable Google Drive links (no OAuth).

**Rationale**:
- OAuth flow adds significant complexity (redirects, token management, refresh tokens)
- Public links are simpler and sufficient for the use case
- Users control access via Google Drive's share settings
- Server downloads the file using a direct download URL (resolved from the share link)

### 2.5. Pre-fetching Strategy

**Decision**: Download the next song in queue while current song plays.

**Flow**:
1. Song A starts playing → immediately begin downloading Song B (if from GDrive)
2. Clients stream from server's local copy
3. When Song A finishes → Song B is already cached → instant transition
4. Clean up Song A's file after Song B starts playing
5. Local uploads are already on server → no pre-fetch needed

**Benefit**: Eliminates buffering delay between songs, creating a seamless listening experience.

### 2.6. Sync Strategy

**Decision**: Controller-based time synchronization with correction.

**Architecture**:
- The **authoritative controller** (admin or moderator who last pressed play/pause/seek) sends periodic progress reports to the server
- Server broadcasts the current playback state (isPlaying, position, lastUpdated timestamp) to all clients
- **Non-controller clients** play/pause based on server state and periodically check for drift
- If drift exceeds 2 seconds, server sends a correction

**Sync Flow**:
```
Controller Client          Server           Other Clients
     │                       │                    │
     │── play/pause/seek ──►│                    │
     │                       │── broadcast ────►│
     │                       │  {isPlaying,     │
     │                       │   position,       │
     │── progress (1s) ───► │   lastUpdated}    │
     │                       │                    │
     │                       │◄── sync check ──►│
     │                       │  (drift > 2s?     │
     │                       │   → correction)   │
```

**Late Joiner Flow**:
1. Client joins room → receives current `playerState`
2. Calculates expected position: `serverPosition + (now - lastUpdated)`
3. Seeks audio to that position and starts playing (if playing)
4. Result: late joiners are instantly in sync

### 2.7. Role System

**Decision**: Three-tier role system with automatic promotion.

| Role | Privileges |
|------|-----------|
| **Admin** (room creator) | Full control - play, pause, seek, skip, reorder/remove queue, chat |
| **Moderator** | Same as Admin minus auto-promotion |
| **Listener** | Can add songs to queue, chat, and listen only |

- First person in room is always admin
- When admin leaves, the next moderator (or oldest participant if no moderator) is promoted
- Promoted user receives a `role:promoted` event

### 2.8. Room ID Format

**Decision**: 6-character alphanumeric (excluding ambiguous characters).

- Uses: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no 0, O, 1, I to avoid confusion)
- Case-insensitive input (converted to uppercase)
- Room IDs are unique and regenerated on collision

### 2.9. No Audio Transcoding

**Decision**: Stream audio files in their original format.

**Rationale**:
- Browsers support MP3, WAV, OGG, FLAC, AAC natively
- Transcoding adds significant server CPU load
- File size limits prevent extremely large files
- Can be added later as an enhancement

### 2.10. Streamed HTTP Uploads (not Socket.IO)

**Decision**: Upload audio over `POST /api/upload` (multipart, streamed to disk via multer) rather than a Socket.IO binary message. Both web and Android use this path.

**Rationale**:
- The old single-shot Socket.IO upload buffered the whole file in memory on both ends; on mobile a large upload took longer than the Engine.IO heartbeat window, so the server dropped the socket mid-upload ("server disconnecting" on Android)
- Streaming keeps memory flat regardless of file size and removes the socket message-size limit from the equation
- XHR (web) and OkHttp (Android) report real byte-level progress
- Server also raises `pingTimeout` to 120s as a safety margin for slow links

**Cleanup**: a song's backing file is deleted immediately when the song is removed from the queue or evicted by the LRU cap (`FileHandler.cleanupByUrl`); anything left is removed with the room directory when the room is torn down.

## 3. API Design

### 3.1. Socket.IO Events

#### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `room:create` | `{ name, role }` | Create a new room |
| `room:join` | `{ roomId, name, role }` | Join existing room |
| `room:leave` | `{ roomId }` | Leave room |
| `file:upload` | `{ roomId, fileBuffer, fileName, fileType }` | Upload audio file |
| `queue:add` | `{ roomId, song }` | Add song to queue |
| `queue:remove` | `{ roomId, songId }` | Remove song from queue (mod+) |
| `queue:reorder` | `{ roomId, fromIndex, toIndex }` | Reorder queue (mod+) |
| `player:play` | `{ roomId }` | Start/resume playback (mod+) |
| `player:pause` | `{ roomId }` | Pause playback (mod+) |
| `player:seek` | `{ roomId, position }` | Seek to position (mod+) |
| `player:next` | `{ roomId }` | Skip to next (mod+) |
| `player:previous` | `{ roomId }` | Go to previous (mod+) |
| `player:progress` | `{ roomId, position }` | Report playback progress (mod+) |
| `player:sync` | `{ roomId, clientPosition, clientTimestamp }` | Request sync check |
| `chat:message` | `{ roomId, message }` | Send chat message |

#### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `room:joined` | `{ roomId, participant, participants, queue, playerState }` | Room join confirmation |
| `participants:update` | `[participant]` | Participant list changed |
| `queue:updated` | `[queueItem]` | Queue changed |
| `player:state` | `{ currentSong, currentIndex, isPlaying, position, lastUpdated }` | Playback state changed |
| `player:ended` | empty | Queue ended |
| `chat:message` | `{ id, sender, message, timestamp, role }` | New message |
| `chat:system` | `string` | System notification |
| `role:promoted` | `{ role }` | User's role changed |

### 3.2. Song Object

```json
{
  "id": "uuid",
  "title": "Song Name",
  "fileName": "song.mp3",
  "url": "/uploads/roomId/fileId.mp3",
  "filePath": "/absolute/path/to/file.mp3",
  "publicUrl": "/uploads/roomId/fileId.mp3",
  "streamUrl": "/uploads/roomId/fileId.mp3",
  "fileType": "audio/mpeg",
  "duration": 0,
  "addedBy": "Username",
  "addedById": "socketId",
  "addedAt": 1700000000000,
  "source": "local" | "gdrive"
}
```

## 4. Security Considerations

- No authentication required (by design for simplicity)
- File size limits prevent resource exhaustion
- Room IDs are unguessable (alphanumeric, 6 chars → ~34M combinations)
- Uploaded files are only accessible within room context
- Chat messages are limited to 500 characters
- No SQL injection surface (no database)
- Socket.IO maxHttpBufferSize: 50MB (control/chat messages only — file uploads go over `POST /api/upload` and are streamed to disk)

## 5. Performance

- Uploads are streamed to disk, so server memory is flat regardless of file size (no whole-file buffering)
- Server memory scales with the number of concurrent rooms × files on disk
- With the default 100MB max file size and the 20-song LRU disk cap, worst-case disk per room is bounded but can exceed the free tier's ephemeral disk; keep `MAX_UPLOAD_MB` conservative on free hosting
- Outbound bandwidth is the practical ceiling on Render free (5GB/month) — streaming a large file to several participants consumes it quickly
- Render free tier (512MB) handles a few concurrent rooms comfortably for normal songs

## 6. Browser Compatibility

- Requires HTML5 Audio API support
- Recommended browsers: Chrome, Firefox, Safari, Edge
- Mobile: iOS Safari, Android Chrome
- Audio formats vary by browser; MP3 has widest support

## 7. Design System

Warm, minimal, tinted. Shared across web and Android so both clients match.

**Palette** — default theme "Warm Mocha" (Aero / glassmorphism). The palette is a single config token block in `index.css` (edit it to re-skin):
- Base `#1F1B16` (solid dark neutral) · surface `#272119` · variant `#312821`
- Text primary `#F8F1E7` (cream) · secondary `#C9BBA8` · muted `#93836F`
- Accent `#D4A373` (warm tan) · strong `#C08A55` · ink `#2A1F14`
- Brown `#8B5E3C` · brass `#E0B584` · burgundy `#9A4E48` · danger `#C97C6A` · sage `#8FA87A`
- Parked palettes kept in code: **Rose & Camel**, **Sage & Brass**, **Champagne** (light).

**Logo:** a cute cat with headphones — `client/public/favicon.svg` + `logo.svg` (web) and `ic_cat_headphones.xml` / `ic_launcher_foreground.xml` (Android), used in the landing + room headers and the app icon.

**Aero player:** the app sits on a **now-playing backdrop** — the current song's album art, blurred + darkened (`body::after`) — so the frosted panels have real colour to blur. When a song has no artwork it falls back to a **per-palette default wallpaper** (a rich mesh gradient, one per theme). The player is a frosted-glass card — translucent fill, thin white border (12–18% opacity), 20–30px blur, ~22px radius, top sheen. Controls are mostly monochrome; only the play button uses the subtle accent; album artwork stays opaque/sharp. Web `.aero` surface; Android `PlayerBar` mirrors it, over an ambient gradient backdrop in `RoomScreen`.

**Principles** (inspired by modern music apps such as Echo Music — principles only, no code copied):
- Translucent, blurred surfaces (glassmorphism) with subtle 1px borders.
- Rounded corners (10–24dp) and pill buttons / segmented tabs.
- One hero player (art tile + scrubber + transport) as the visual anchor.
- Gradient accent for primary actions; low-chroma neutrals elsewhere.

**Implementation:**
- Web: `client/src/index.css` tokens + component classes (`.card`, `.btn`, `.input`, `.segmented`, `.chip`, `.art-tile`, `.progress-bar`). Legacy classes (`.cassette-frame`, `.walkman-btn`, `.walkman-input`) are aliased to the new look so older components restyle automatically.
- Android: `WojoColors.kt` (palette + `darkColorScheme` + `Shapes`) applied via `WojoTheme` in `Theme.kt`.

**Themes:** tokens are grouped per theme under `:root[data-theme="..."]` in `index.css` (default `mocha`; parked: `rose-camel`, `sage-brass`, `champagne`). `client/src/utils/theme.js` (`getTheme`/`setTheme`/`initTheme`) + `main.jsx` apply the saved choice; components only read tokens, so adding a theme is one token block + a `THEMES` entry. Android multi-theme is parked (IMPLEMENTATION_PLAN Section 23).

## 8. Future Considerations

- **Authentication** - Simple password protection for rooms
- **Persistence** - Optional database for room history
- **Transcoding** - Server-side audio conversion for unsupported formats
- **CDN / object storage** - Offload large-file storage to R2/B2 for 500MB+ audiobooks; private bucket + short-lived presigned URLs gated by room membership (see IMPLEMENTATION_PLAN Section 15.1)
- **P2P local-source transfer** - WebRTC/WebTorrent so a peer's local file reaches other peers without the server storing it (Section 15.2)
- **Pure local-source sync** - When every peer already has the file, sync only playback state (Section 15.3; implemented as the "Local Play" source)
- **VLC-inspired features** - Playback speed, A-B loop, sleep timer, bookmarks, equalizer, m3u import/export (features/concepts only — VLC is GPL, no code reused; see Section 16)
- **Volume Control** - Per-participant volume adjustment
- **Playlist Import** - From Spotify, YouTube, local files