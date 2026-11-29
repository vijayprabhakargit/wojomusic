# Implementation Plan — Wojo Music

This document breaks the requested work into discrete steps. Each step is checked
off as it is completed.

---

## Goal 1 — Fix the scrolling bug (Chat + Queue)

**Problem:** As chat messages accumulate (and as the queue grows), the panel and
the overall page keep growing vertically instead of staying a fixed size. The user
should be able to scroll *inside* the chat/queue while the surrounding layout stays
a constant height.

**Root cause:** In `client/src/pages/Room.jsx` the root container uses
`minHeight: '100vh'` with no fixed height. Because the parent height is not bounded,
the flex children (`flex: 1`) grow to fit their content instead of scrolling. The
chat list also has no height cap (the queue is capped at `350px`, which is why it
behaves differently). Additionally `scrollIntoView` is used for auto-scroll, which
scrolls the whole page.

### Steps

- [x] **1.1** Add a reactive `isMobile` viewport hook in `Room.jsx` (replace inline
  `window.innerWidth < 768` reads so resizing works correctly).
- [x] **1.2** Make the Room root a fixed-height flex column (`height: 100vh`,
  `overflow: hidden`) on desktop so children can scroll internally.
- [x] **1.3** Constrain the main content row and the right-hand column with
  `minHeight: 0` so flex children are allowed to shrink and scroll.
- [x] **1.4** Give the Queue and Chat panel containers bounded heights
  (`minHeight: 0` on desktop; a capped height on mobile) and keep `overflow: hidden`.
- [x] **1.5** Remove the hard `maxHeight: '350px'` in `QueuePanel.jsx` and let the
  list fill its container with `flex: 1; overflow-y: auto; min-height: 0`.
- [x] **1.6** Fix `Chat.jsx` auto-scroll to scroll the message container directly
  (`scrollTop = scrollHeight`) instead of `scrollIntoView`, so only the chat scrolls.

---

## Goal 2 — Rebrand to "Wojo Music"

Rename user-facing branding from "Walkman Room" / "music-room" to **Wojo Music**.
Replace the logo with a minimalist cat wearing headphones.

### Steps

- [x] **2.1** Create a new minimalist cat-with-headphones SVG logo
  (`client/public/favicon.svg`) and reuse it in the UI (Landing + Room headers).
- [x] **2.2** Update `client/index.html` `<title>` and favicon reference.
- [x] **2.3** Update `client/src/pages/Landing.jsx` heading, tagline, and footer.
- [x] **2.4** Update `client/src/pages/Room.jsx` top-bar brand name.
- [x] **2.5** Update `client/src/index.css` theme comment.
- [x] **2.6** Update `server/index.js` startup log message.
- [x] **2.7** Update package names: root `package.json`, `server/package.json`,
  `client/package.json` (and lockfiles where trivial).
- [x] **2.8** Update `render.yaml` (service name, comment, `CLIENT_URL`).
- [x] **2.9** Update `README.md` and `DESIGN.md` branding.

---

## Goal 3 — Verify

- [x] **3.1** Build the client (`npm run build` in `client/`) to confirm no syntax
  errors after the edits.

---

## Goal 4 — LRU Queue (max 20 songs)

**Problem:** The queue can grow unbounded, consuming memory and making the UI
hard to navigate.

**Solution:** Cap the queue at 20 songs using LRU (Least Recently Used) eviction.
When a song is played, it's marked as recently used. When a new song is added and
the queue is full, the least recently used song (preferring never-played songs,
then oldest played) is automatically evicted. The currently playing song is never
evicted.

### Steps

- [x] **4.1** Add `MAX_QUEUE_SIZE = 20` constant and `lastPlayedAt` field to
  queue items in `server/rooms.js`.
- [x] **4.2** Add `markSongPlayed(roomId, songId)` method to `rooms.js` — sets
  `lastPlayedAt` to `Date.now()` when a song starts playing.
- [x] **4.3** Add `evictLRU(roomId)` method to `rooms.js` — when queue exceeds
  max size, finds the least recently used song (excluding current), removes it,
  and returns it.
- [x] **4.4** Wire up `playSong()` in `server/index.js` to call
  `markSongPlayed()` when a song starts, so played songs are preserved.
- [x] **4.5** Wire up `queue:add` handler in `server/index.js` to call
  `evictLRU()` after adding, and emit a system chat message when eviction happens.
- [x] **4.6** Update `QueuePanel.jsx` to show queue count as `X/20`.
- [x] **4.7** Build and verify.

---

## Goal 5 — Queue UX fixes (upload progress, click-to-play, reorder & delete bugs)

**Problem:** Four user-facing issues degrade the queue experience:
1. Uploading multiple files shows no progress (just "Uploading...").
2. No way to click a queue item to play it directly.
3. Drag-to-reorder silently breaks after first use (server `callback` is `undefined`).
4. Remove song silently breaks after first use (same root cause as #3).

**Root cause of #3 & #4:** Client emits `queue:remove` / `queue:reorder` without
a callback argument. The server tries to call `callback()` → throws TypeError →
catch block throws again → Socket.IO handler degrades → subsequent operations fail.

### Steps

- [x] **5.1** Show upload progress (`2/5`, `3/5`, etc.) in `SourceSelector.jsx`
  while uploading multiple files.
- [x] **5.2** Add `player:playSpecific` event on server to play a specific queue index.
- [x] **5.3** Add `playFromQueue(index)` to `useSocket.js`.
- [x] **5.4** Pass `onPlayFromQueue` from `Room.jsx` to `QueuePanel.jsx`.
- [x] **5.5** Add click handler on queue items in `QueuePanel.jsx` to play via click.
- [x] **5.6** Fix `queue:remove` and `queue:reorder` in `server/index.js` —
  guard `callback()` with `if (callback)` so undefined callbacks don't throw.
- [x] **5.7** Add promise callbacks to `removeFromQueue` / `reorderQueue` in
  `useSocket.js` for reliable server acknowledgement.
- [x] **5.8** Build and verify.

---

## Notes / Decisions

- Internal CSS class names (`walkman-btn`, `walkman-input`, `--cassette-*`) are
  kept as-is to avoid a large, risky rename across every component. Only
  user-visible branding changes. (Can be renamed later if desired.)
- npm package names cannot contain spaces, so `wojo-music` is used there while the
  displayed brand is "Wojo Music".

---

## Goal 6 — Mobile layout fixes + desktop UX polish

**Problem 1 (Mobile scrolling):** On mobile the root uses `height: auto` and
`overflow: visible`, so the page grows vertically instead of being a fixed
viewport height with internal scrolling in the panels. Desktop was fixed in
Goal 1 but mobile was left out.

**Problem 2 (Verify mobile/desktop):** Need to confirm every feature works
seamlessly on both mobile and desktop viewports.

**Problem 3 (Panel buttons on desktop):** The Queue/Chat/People tab buttons are
shown on desktop even though all panels are always visible there — they serve no
purpose and confuse users. On mobile they're essential for panel switching.

### Steps

- [x] **6.1** Fix mobile root container — use `height: 100dvh` and
  `overflow: hidden` (same as desktop) so the page doesn't grow vertically.
- [x] **6.2** Give the right column `flex: 1` on mobile so the active panel
  fills remaining viewport height instead of using hardcoded `minHeight`.
- [x] **6.3** Hide the Queue/Chat/People tab buttons on desktop (wrap in
  `{isMobile && (...)}`).
- [x] **6.4** Verify all features work on both mobile and desktop:
    - Create/join room (Landing page responsive styles)
    - Play/Pause/Next/Prev controls
    - Progress bar & seek
    - Upload files and show progress
    - Queue: add, remove, drag-reorder, click-to-play
    - Chat: send messages, auto-scroll, system messages
    - Participants list
    - Source selector modal (overlay on both viewports)
- [x] **6.5** Build and verify.

---

## Goal 7 — YouTube link support (paste a link → add to queue)

**Problem:** Users can only add music from local file uploads or Google Drive.
There's no way to paste a YouTube link and have the audio automatically added
to the queue.

**Solution:** Add a third "YouTube" tab in the SourceSelector modal. When a
YouTube URL is pasted, the server fetches video info (title, duration) using
`ytdl-core` and adds it to the queue with `source: 'youtube'`. When the song
reaches the top of the queue, the server downloads just the audio stream via
`ytdl-core`, caches it as an MP3 on disk, and streams it to all clients
(following the same deferred-download pattern as Google Drive).

### Steps

- [x] **7.1** Add `downloadFromYoutube(url, roomId, songId)` method to
  `server/fileHandler.js` — uses `ytdl-core` to download audio-only stream,
  saves to disk, returns `{ filePath, publicUrl }`.
- [x] **7.2** Add `getYoutubeInfo(url)` method to `server/fileHandler.js` —
  uses `ytdl.getInfo(url)` to extract video title and duration.
- [x] **7.3** Add `youtube:add` socket event in `server/index.js` — receives
  YouTube URL, fetches video info, adds to queue with `source: 'youtube'`.
- [x] **7.4** Handle `source: 'youtube'` in `playSong()` in `server/index.js` —
  calls `downloadFromYoutube` when the song is about to play (same pattern as GDrive).
- [x] **7.5** Handle `source: 'youtube'` in `preFetchSong()` in `server/index.js` —
  pre-fetches the next YouTube song if it's coming next.
- [x] **7.6** Add YouTube tab to `client/src/components/SourceSelector.jsx` —
  text input for YouTube URL, "Add to Queue" button.
- [x] **7.7** Build and verify.

---

## Goal 8 — Fix "Sign in to confirm you're not a bot" in production (Render)

**Problem:** Streaming works locally but fails (`playabilityStatus.status = LOGIN_REQUIRED`, reason
"Sign in to confirm you're not a bot").

**Root causes (verified against youtubei.js v18.1.0 + bgutils-js v4.0.3 sources
and the yt-dlp PO Token Guide):**

1. **No session-bound PoToken.** We mint a content-bound (video ID) token per
   request via `getBasicInfo(id, { po_token })`, but never pass a token to
   `Innertube.create({ po_token })`. Per the library docs: "If not provided,
   session bound token will be used" — we never provide one, so on flagged
   datacenter IPs (Render egress) the session itself is untrusted →
   LOGIN_REQUIRED. Critically, `Innertube.create({ po_token })` is also what
   sets `Player.po_token`, which is stamped as the `pot=` query parameter on
   every deciphered googlevideo URL — and GVS requires a PoToken for web /
   web_music / android / ios clients. Without it, CDN URLs 403 or throttle.
2. **Visitor-data identity inconsistency.** We re-scrape a fresh visitor token
   from the homepage every 30 min and discard it on restart, while the BotGuard
   minter's attestation ran under a different identity. The WebPO token must be
   minted from the SAME visitor data the session uses, and that
   (visitorData, token) pair must be persisted and reused — the "stateful
   session" pattern from tombulled/innertube and Metrolist.
3. **No rotation/recovery.** When a (visitorData, token) pair gets flagged we
   retry it forever. References rotate identity on LOGIN_REQUIRED.
4. **Stale CDN URL cache across identity changes.** googlevideo URLs are
   session/IP-bound; after an identity rotation the old cache is poison, and a
   403 mid-stream is never retried with a fresh URL.

### Steps

- [x] **8.1** Rework `server/poToken.js` into a robust PoToken provider: one
  shared BotGuard minter with TTL refresh, automatic rebuild on mint failure,
  and `mint(contentBinding)` usable for both session-bound (visitor data) and
  content-bound (video ID) tokens.
- [x] **8.2** Implement the two-token architecture in `server/youtube.mjs`:
  create session → read the *actual* `session.context.client.visitorData` →
  mint a session-bound token from that exact value → recreate Innertube with
  `{ visitor_data, po_token }` (this sets `Player.po_token` → `pot=` on all
  deciphered URLs) → keep per-request content-bound tokens for WEB clients.
- [x] **8.3** Persist the session identity `{ visitorData, sessionToken }` to
  disk (env-configurable path, `YT_SESSION_FILE`) and reload it on boot, so
  restarts on Render reuse the same trusted identity instead of starting cold
  on every deploy.
- [x] **8.4** Add identity rotation: on the bot check (LOGIN_REQUIRED), mark
  the current identity flagged, mint a brand-new visitorData + session-token
  pair, recreate the session, clear caches, and retry once. Guard with a
  cooldown to prevent rotation storms.
- [x] **8.5** Cache hygiene in `server/fileHandler.js`: clear the stream URL
  cache on identity rotation; if the CDN returns 403 mid-proxy, invalidate the
  cached URL for that video and refetch once with a fresh URL.
- [x] **8.6** Add a `/api/yt-debug` endpoint in `server/index.js` and upgrade
  `diagnose()` to report egress IP, identity age, session-token presence and a
  per-client status matrix for production diagnosis.
- [x] **8.7** Update `YOUTUBE_INNERTUBE_RESEARCH.md` documenting the two-token
  architecture (session-bound vs content-bound) and rotation policy.
- [x] **8.8** Run local test scripts and verify end-to-end (getInfo →
  getStreamUrl → proxy → 206 partial content).

### Post-plan fixes (found while verifying)

- [x] **9.1** Invalid client key: `CLIENT_ORDER` used `WEB_REMIX`, which is not
  a valid key in youtubei.js 18.x (`Constants.SUPPORTED_CLIENTS` has
  `YTMUSIC`; the InnerTube protocol name `WEB_REMIX` throws
  `Invalid client: WEB_REMIX`). Replaced with `YTMUSIC`, dropped `TV`
  (TVHTML5 returns `UNPLAYABLE :: The page needs to be reloaded`), and
  reordered to `ANDROID_VR, IOS, WEB, YTMUSIC` so the WEB clients (most
  likely to get bot-checked on datacenter IPs) come after the reliable
  native clients. Updated `WEB_CLIENTS`, the `diagnose()` client matrix,
  `server/tests/test_diag.mjs` and `server/tests/youtube.test.mjs`.
  Verified locally: full chain getInfo -> getStreamUrl -> CDN 206; matrix
  15/15 pass; proxy tests 2/2 pass against a running server.

## Section 10 - Production debug: expose the REAL Innertube path

Context: /api/yt-debug (diagnose()) probes getBasicInfo per client and
reported all-OK in production, yet the socket path still throws
"Sign in to confirm you're not a bot". We need to run the EXACT
production code path (getInfo / getStreamUrl fallback chain) against a
user-supplied URL and capture every step, so the user can share real
production output for any video (e.g. xvT1jH8B9AM).

- [x] **10.1** Debug log ring buffer in `server/youtube.mjs`: `dbg()`
  appends timestamped lines to an in-memory array (cap 300) in addition
  to stdout; export `getDebugLog()` / `clearDebugLog()`.
- [x] **10.2** New endpoint `GET /api/yt-debug-info` in `server/index.js`
  (same optional `YT_DEBUG_KEY` guard as /api/yt-debug): accepts
  `url` (full YouTube URL) or `videoId`; extracts the id the same way
  the socket path does (`fileHandler._extractVideoId`); then runs the
  REAL production path - `fileHandler.getYoutubeInfo(url)` (the getInfo
  fallback chain) and, when `stream=1`, `getStreamUrl` too - capturing
  per-phase timing, the thrown error (message + name), identity info,
  and the debug log buffer. Returns JSON.
- [x] **10.3** Local verification: run the server locally, hit
  `/api/yt-debug-info?url=https://www.youtube.com/watch?v=xvT1jH8B9AM`
  and confirm per-client trace + sane result.
- [ ] **10.4** Commit + push (Render auto-deploys), then the user calls
  the endpoint with their failing URL and shares the JSON so we can
  pinpoint where the real path diverges from diagnose().
## Section 11 - Production bot-check: root cause and fix path

Root cause (verified via /api/yt-debug-info on production): Render's shared
datacenter egress IP is flagged by YouTube for ANONYMOUS sessions - all
clients (ANDROID_VR, IOS, WEB, YTMUSIC) return LOGIN_REQUIRED, freshly
rotated identities are re-flagged within seconds, and the token pipeline
itself is healthy. Identity rotation cannot fix this; our retry storms
(~40 player calls per failed user action) escalate the flag. Full findings
in YOUTUBE_INNERTUBE_RESEARCH.md, section "2026-09 Session".

- [x] **11.1** (result: WEB_EMBEDDED/TV_EMBEDDED throw "This video is unavailable" even for embeddable videos from a residential IP - dead end, chain unchanged) Diagnose matrix gains WEB_EMBEDDED/TV_EMBEDDED (yt-dlp: no
  PO token required for web_embedded); /api/yt-debug accepts `&client=`
  to probe a single client; MEASURED in production before any chain change.
- [ ] **11.2** Cookie login: YT_COOKIE env (throwaway Google account) ->
  Innertube.create({ cookie }); youtubei.js HTTPClient natively supports
  cookie + SAPISID auth. Cookie must be PRESERVED across identity
  rotations (rotation only re-mints visitorData).
- [ ] **11.3** Circuit breaker: global LOGIN_REQUIRED cooldown so requests
  fail fast with a clear error instead of escalating the IP flag.
- [ ] **11.4** Only if 11.1 and 11.2 fail: hand-rolled
  MEDIA_CONNECT_FRONTEND (client 95) raw /player fetch probe
  (youtubei.js 18.1.0 cannot send it - context is force-overwritten).

## Section 12 - Music-first playback (app-model parity)

Their playback works because it is ON-DEVICE (user IP + on-device
BotGuard), not because of a magic client. Web parity = YTM catalog +
music clients + attestation minted in the USER browser.

- [x] **12.1** Analysis complete (research doc updated).
- [x] **12.2** YTM catalog search: searchMusic + GET /api/music-search
  (verified locally: 14 song rows; YTM type:songs filter broken in
  18.1.0, client-side row filter used; thumbnails TBD).
- [ ] **12.3** Client-side PoToken relay (browser mints, server uses).
- [ ] **12.4** YTMUSIC-first ordering for music track IDs.
- [ ] **12.5** Production verification end-to-end (search -> play).

## Section 13 - Web client: YouTube IFrame playback engine (replaces server download path)

Decision: web client plays YouTube via the IFrame Player API (known working
from websites; no bot-check possible). Video hidden by default (audio-only,
album-art covering it), toggleable per user. Server InnerTube path stays in
the codebase for the future Android client. 3-mode toggle: audio-only
(default) / video on / video off - audio never stops, per-user choice.

- [x] **13.1** Server: youtube:add extracts videoId, oEmbed title fallback
  (server/index.js) + rooms.js addToQueue preserves videoId (was being
  dropped by the field whitelist - would have broken the iframe entirely).
- [x] **13.2** YtIframePlayer component: hidden iframe wrapper with
  play/pause/seek/getPosition/getDuration imperative API, onEnded/onError,
  video-on/off visibility (client/src/components/YtIframePlayer.jsx).
- [x] **13.3** Server: playSong() - youtube songs WITH videoId go straight
  to processSong() (no download, no bot-check); legacy no-videoId items
  keep the server path as fallback. preFetchSong() skips them.
- [x] **13.4** Room.jsx: engine branching - youtube+videoId songs use
  YtIframePlayer, local/gdrive keep the <audio> element; same sync logic
  (player:progress / drift correction) reused; autoplay-gesture "tap to
  join" overlay for guests; error 101/150 -> watch-on-YouTube fallback.
- [x] **13.5** Video toggle UI: Show/Hide video button; iframe overlays the
  artwork when on (fixed centered 16:9 overlay), hidden 1px behind it when
  off; hide button on the overlay itself.
- [x] **13.6** Client builds clean (vite, 54 modules). Local e2e test of a
  real YouTube room still pending user verification (needs browser +
  audio check); server-side syntax checked.
- [x] **13.7** Inline video UX: the iframe no longer opens as a popup - it
  is always mounted inside the WalkmanPlayer card. "Show video" expands the
  deck with a 16:9 video screen above the reels; "Hide video" collapses it
  back to the usual music-player look (iframe goes 1px inside the
  overflow-hidden frame, audio keeps playing). YouTube's own controls are
  disabled (controls=0, disablekb) so all control stays on the walkman
  transport and nobody desyncs the room via the video.
- [x] **13.8** UX fix: Show/Hide Video button moved from below the deck into the walkman status row, left of "Add Song" (only rendered when a YouTube video screen is available).
- [x] **13.9** Sync fix: toggling video no longer drags playback back seconds. Root cause: showVideo was in the main sync effect deps + drift check compared the live iframe position against the STALE stored playerState.position (server only broadcasts state on play/pause/seek/song-change). Now: showVideo removed from deps; drift compares against live expected position (position + (now - lastUpdated)); ytStartAt uses live position too.
- [x] **13.10** Seek sync fix: seeks by admin/moderator now apply to ALL listeners while playing (both engines). Root cause: main sync effect did not depend on playerState.position, so seek broadcasts (and server drift corrections) never re-ran it; also audio drift check compared against the stale stored position. Now position is a dep and both engines drift-correct against livePosition(ps). Sub-2s seeks intentionally ignored (drift tolerance); listeners remain role-gated from seeking.

## Section 14 - Fix Android upload disconnect + streamed uploads + cleanup

**Problem:** Uploading a local file from the Android app dropped the server
connection. Root cause: the Android client read the *entire* file into memory
and emitted it as a single Socket.IO binary message. On a slow mobile link the
upload outlasted the Engine.IO heartbeat window (`pingTimeout`, default 20s), so
the server treated the client as dead and closed the socket mid-upload. The same
single-shot pattern also buffered the whole file in the server's 512MB heap.

**Solution:** Move file uploads off Socket.IO onto a streaming HTTP endpoint, and
fix the file-cleanup leaks found while auditing teardown.

- [x] **14.1** Server: raise `pingTimeout` to 120s (and set `pingInterval`) so a
  large/slow upload can't trip the heartbeat.
- [x] **14.2** Server: `POST /api/upload?roomId=...` — multer streams multipart to
  disk (never buffered in memory), enforces `MAX_UPLOAD_MB` (default 100), returns
  the file record. `FileHandler.registerUploadedFile` registers it for cleanup.
- [x] **14.3** Server: fix cleanup leaks — `queue:remove` and `evictLRU` now delete
  the song's file via `FileHandler.cleanupByUrl`; removed the dead per-song cleanup
  in `playSong` (queue-item id never matched the file-registry id, so it was a no-op).
- [x] **14.4** Web: `uploadFile` streams the File over HTTP (XHR) with byte-level
  progress; `SourceSelector` shows `current/total · percent`; added `/api` to the
  Vite dev proxy.
- [x] **14.5** Android: `SocketClient.uploadFile` streams straight from the content
  URI via OkHttp multipart (no `readBytes()`), with progress; `SourceSelectorSheet`
  resolves the display name and size from the resolver instead of loading bytes.
  Added the OkHttp dependency.
- [x] **14.6** Verified: web build + lint clean; Android `:app:compileDebugKotlin`
  (forced rerun) BUILD SUCCESSFUL; end-to-end integration test passed (streamed
  upload, file on disk, `queue:remove` deletes the file, unknown room rejected,
  room dir removed on last leave).
- [x] **14.7** Docs: README/DESIGN updated with the real Render limits (512MB RAM,
  0.1 CPU, 5GB/month bandwidth, ephemeral disk), the streaming-upload decision, and
  the cleanup guarantees.

## Section 15 - Roadmap: large-file storage & local/P2P playback (planned, NOT implemented)

Context: Section 14 removed the 30MB cap (now 100MB, streamed), but files still
land on Render's ephemeral disk and every streamed byte counts against Render's
5GB/month bandwidth. For real 500MB+ audiobooks, two directions are parked here.

### 15.1 Object storage (Cloudflare R2) for large files — planned

- **Why:** R2 gives 10GB free storage and **free egress**; a 500MB audiobook is
  ~$0 (see the cost analysis). Render free has an ephemeral disk and only 5GB/month.
- **Render:** Render has no GA object storage (only an alpha/waitlist product), so
  use an external provider (R2 / B2 / S3). A Render service calls R2 over HTTPS —
  no special support needed.
- **Design:** server issues **presigned PUT** (upload) and **presigned GET**
  (stream) URLs; the client uploads/streams directly to/from R2; the server keeps
  only metadata + playback sync. Reuses the streaming-upload UX from 14.2/14.4/14.5.
- **Security (important):** keep the bucket **private**; never a public bucket.
  Access only via **short-lived presigned URLs** gated by a server-side room-membership
  check. Use unguessable object keys. (The current `/uploads/<roomId>/<name>` static
  path is itself weakly protected — anyone with the room code can fetch.)
- **Deletion policy:** decouple the object from the room. Default to a **persistent
  library** (so audiobooks survive and can be resumed); deletion is explicit
  (DeleteObject is free) and/or an **R2 lifecycle rule** (e.g. expire after 60-90
  days) bounds storage cost. Offer a per-upload **"Keep in library" vs "Temporary
  (delete with room)"** toggle.
- **Open questions:** presigned URL expiry vs long audiobook sessions; reference
  counting vs orphan cleanup; ties into Section 16 (library/persistence, resume).

### 15.2 P2P local-source transfer (WebRTC) — planned

- **Model:** A keeps the file locally; only metadata hits the server; the existing
  Socket.IO connection does WebRTC **signaling**; B pulls chunks from A over a
  WebRTC DataChannel (or WebTorrent). Once B has the bytes, both play locally and
  the current server sync handles play/pause/seek/timestamp.
- **Caveats:** A must stay online for the transfer; symmetric NAT / carrier-grade
  NAT (mobile) needs a **TURN relay** (which then carries the bytes); **browsers
  can't easily persist 500MB to disk** (memory / IndexedDB / File System Access
  API) — Android is fine; WebTorrent is browser-native, Android would need
  libtorrent or a custom WebRTC client.
- **Privacy:** the file never leaves the peers, but ICE can expose A's IP to B
  unless relayed.
- **Effort:** high. Treat as Phase 2.

### 15.3 Pure local-source sync (both peers already have the file) — DONE (Section 20)

- **Zero transfer:** each peer selects the same file locally; only playback state
  syncs. Requires a shared media key (e.g. a content hash) so peers match. This is
  the trivial subset of 15.2 and covers "we both already downloaded the audiobook".
  Ship it alongside the library/resume work rather than waiting on P2P.

## Section 16 - Roadmap: VLC feature import (planned, NOT implemented)

**Licensing:** VLC is GPLv2+ (C/C++, native libvlc). We must **not** copy VLC code
into Wojo (it would impose GPL obligations; Wojo has no GPL license). We borrow
**features/concepts** and credit VLC in the README as prior art. Android already
uses Media3/ExoPlayer — the modern equivalent of libvlc — so we're structurally
aligned without GPL.

**Feature shortlist (portable to our web + Media3 stack):**
- Media library / local browsing (Android MediaStore; web File System Access API)
- Playlist import/export: `.m3u` / `.m3u8` / `.pls` (maps onto our queue)
- **Playback speed** (ExoPlayer `setPlaybackSpeed`; web `audio.playbackRate`) — key for audiobooks
- **A-B loop** (great for study/audiobooks)
- **Sleep timer**
- **Bookmarks** + resume position (ties into the library/resume work)
- Equalizer (ExoPlayer audio effects; Web Audio API)
- Repeat / shuffle modes
- Media info / metadata display
- Arbitrary network stream / URL input (beyond YouTube + Drive)
- Subtitle / audio-track selection (for video)
- **Design reference:** VLC's own "Network Synchronization" solves the same problem
  Wojo does (synced playback across devices) — cite it as prior art for our sync model.

**Attribution:** add a "Credits / Prior art" note in the README crediting VLC
(features inspired by; no code used) when this lands.

## Section 17 - UI revamp (planned) - NEXT

Move away from the retro cassette theme to a minimal, tinted design.

- **Palette:** cream base (`#F5EFE6`), cocoa/brown accent (`#6B4F3A`), muted purple
  (`#7C6BA8`), plus a dark variant. Tokens only — no hard-coded colors in components.
- **Web:** rewrite `client/src/index.css` tokens and convert the inline styles in
  `Room.jsx` / `WalkmanPlayer.jsx` to tokens/classes; swap `Share Tech Mono` for
  Inter/Manrope.
- **Android:** `WojoColors.kt` + a real Material 3 theme (`ColorScheme`, `Typography`,
  `Shapes`); rounded surfaces, no cassette reels.
- **Keep the player as the hero:** album-art tile, scrubber, transport, source badges.

## Next up (execution order)

1. **Local-only playback** (Section 15.3 + local-source + resume timestamps, items
   #3/#6): play from the user's device with no server upload, unified source badges,
   resume-from-timestamp. Optionally extend to P2P later (15.2).
2. **UI revamp** (Section 17).
3. VLC features (Section 16) layered on top (speed, A-B loop, sleep timer, m3u).
4. R2 object storage (15.1) / P2P transfer (15.2) when large-file sharing is needed.

## Section 18 - Fix YouTube play latency (blocking stream resolution)

**Problem:** pressing play on a YouTube song took seconds to MINUTES before
playback started (worst on long videos). Root cause: `playSong` awaited
`getYouTubeStreamUrl(videoId)` *before* emitting `player:state`, so the whole
room waited on the server-side InnerTube client walk (getBasicInfo across
clients + BotGuard PoToken mints + possible identity rotation) — even desktop
clients, which play via the YouTube IFrame and never need that URL.

**Fix:** never block playback on stream resolution.
- [x] **18.1** Server: `playSong` now calls `processSong()` immediately for a
  YouTube song with a `videoId` (IFrame starts at once) and resolves the audio
  stream in the background via `warmYouTubeStream`.
- [x] **18.2** Server: `warmYouTubeStream` publishes the resolved stream URL
  (`queue:updated`) and, if the song is still current, re-emits `player:state`
  with the LIVE position preserved, so mobile can upgrade to `<audio>` without
  jumping back. Failure is non-fatal.
- [x] **18.3** Server: `preFetchSong` warms the next YouTube song's stream URL
  in the background (previously it skipped YouTube entirely), so the next play
  is instant for mobile. Net InnerTube calls stay ~1 per song.
- [x] **18.4** Server: `FileHandler.getYouTubeStreamUrl` de-duplicates concurrent
  resolutions for the same video (never run two expensive walks at once).
- [x] **18.5** Client: the `<audio>` sync effect now gates the IFrame branch on
  `!preferAudioStream`, so once `streamUrl` arrives the mobile client switches
  from the IFrame to `<audio>` (background playback); initial audio seek uses
  `livePosition` so joins/switches don't restart from 0.
- [x] **18.6** Verified: integration test — `player:state` for a YouTube song now
  arrives in ~5ms (was blocked for the full extraction), and the stream URL is
  published later in the background. Web build + lint clean.

## Section 19 - Stable user identity (leave and return as the same user)

**Problem:** leaving and rejoining a room showed the user as "V (1)" and lost
their role. Participants were keyed only by `socket.id` (which changes on every
connection) and names were de-duplicated globally, so a returning user collided
with their own lingering session and was treated as a new person. There was no
way to recognize "the same user", and the admin/owner could not reclaim their
role.

**Fix:** a stable, client-generated identity that survives leaving/rejoining.
- [x] **19.1** Client: generate a persistent `userId` (uuid) once —
  `localStorage['wojo:userId']` (web) and SharedPreferences (Android). Android's
  `SessionStore.clear()` now clears only the room membership, never the `userId`.
- [x] **19.2** Server: `addParticipant(roomId, socketId, { name, role, userId })`
  now (a) removes any existing participant with the same `socketId` (no
  duplicate-socket ghosts), and (b) if a participant with the same `userId`
  exists, treats the join as a **reconnect** — adopts the new socket and keeps
  their role — instead of creating "V (1)".
- [x] **19.3** Server: name de-duplication now runs only against OTHER
  identities, so a returning user never collides with their own session.
- [x] **19.4** Server: the room remembers `ownerId`; on return the owner always
  gets `admin` back, and any interim admin is demoted to `moderator`.
- [x] **19.5** Both clients send `userId` on `room:create`/`room:join`; the web
  landing prefills the last-used name (`wojo:userName`). `room:create`/`room:join`
  now guard a missing ack callback (prevents a server crash on bad input).
- [x] **19.6** Verified: integration test (13/13) — creator is admin, reconnect
  keeps name "V" + admin (no duplicate), a DIFFERENT identity still gets "V (1)",
  owner leaves → W promoted → owner returns and reclaims admin (W demoted to
  moderator). Web build + lint clean; Android `:app:compileDebugKotlin` BUILD
  SUCCESSFUL.

## Section 20 - Local Play (4th source: each peer plays their own file)

**Goal:** a source where nothing is uploaded. Each listener points at a file
already on their own device; only playback state is synced. This is the
"pure local-source sync" (Section 15.3) shipped ahead of P2P.

**Flow (as specified):** A selects a local file → the item enters the queue in a
**HOLD** state. When B selects the same file, the two are **fingerprint-matched**;
if they match, the item is **released** and both peers play it simultaneously with
the server syncing play/pause/seek/position. A mismatch (different file) stays
held.

- [x] **20.1** **Fingerprint** (identical on web + Android, byte-for-byte):
  `sha256("wojo-local-v1|" + uint64be(size) + first≤1MB + last≤1MB)`, hex. Cheap
  to compute (reads ~2MB) so it's practical for 500MB files.
- [x] **20.2** **Server** (`rooms.js`): `provideLocalFile` creates/updates a queue
  item keyed by `mediaKey` (so the same file is ONE item, never duplicated) and
  tracks a `providers` map. `held = providerCount < 2`; released at ≥2 distinct
  participants. `removeLocalProvider` re-holds items when a provider leaves and
  removes items at zero providers (unless currently playing). Held items are
  skipped by `playSong` (`server/index.js`).
- [x] **20.3** **Protocol:** `local:provide { roomId, mediaKey, fileName, size,
  duration, title }` → `{ success, queueItem, ready, providerCount }`. Item gains
  `source:'local-device'`, `mediaKey`, `held`, `providers`, `providerCount`.
- [x] **20.4** **Web:** `utils/fingerprint.js` + `utils/localFiles.js` (in-memory
  file map with cached object URLs), `provideLocalFile` in `useSocket`, a **Local
  Play** tab in `SourceSelector`, `Room.getSongUrl` resolves `local-device` to the
  local blob URL, a "select this file to join" banner, and a queue badge
  (waiting n/2 vs ready).
- [x] **20.5** **Android:** `protocol/Fingerprint.kt` + `protocol/LocalFileStore.kt`,
  `SocketClient.provideLocalFile`, a **Local** tab in `SourceSelectorSheet`,
  `ExoPlayerManager.resolveUrl` plays the local `content://` URI, and a queue badge.
- [x] **20.6** **Verified:** integration test (10/10) — held until 2 providers,
  matching key releases and stays one item, different key is a separate held item,
  ready item plays, held item is not playable, provider leaving re-holds the item.
  Web build + lint clean; Android `:app:compileDebugKotlin` BUILD SUCCESSFUL.

**Limits / follow-ups:** local files live in memory for the session (re-select
after a reload); a peer who doesn't have the file can't hear a local item (they
must select their own copy). **P2P transfer (15.2)** is the follow-up so a peer
without the file can obtain it.

## Section 21 - UI/UX revamp (warm, minimal, tinted)

**Goal:** move away from the retro cassette theme to a modern, minimal, tinted
design (cream / brown / muted purple) with translucent, rounded surfaces, applied
consistently on web and Android. Reference for principles (not code): Echo Music
(GPL-3.0) — glassmorphism, rounded shapes, pill nav, gradient cards.

- [x] **21.1** Web design system (`client/src/index.css`): warm token set (dark +
  light via `prefers-color-scheme`), Inter font, component classes (`.card`,
  `.btn`, `.icon-btn`, `.input`, `.segmented`, `.chip`, `.role-badge`,
  `.progress-bar`, `.art-tile`, `.visualizer`). Legacy classes
  (`.cassette-frame`, `.walkman-btn`, `.walkman-input`) are aliased so existing
  components restyle automatically.
- [x] **21.2** Web surfaces rebuilt: `WalkmanPlayer` (album tile + scrubber +
  pill transport + source chip, reels removed), `Landing` (hero card, segmented
  tabs, pill role chips), `Room` shell (glass top bar, room-id chip, panel
  borders). Replaced all hardcoded retro-gold `rgba(192,160,96,…)` with the
  `--accent-rgb` token across components.
- [x] **21.3** Web shell metadata (`index.html`): Inter preconnect, `theme-color`,
  description, updated title.
- [x] **21.4** Android theme: new `WojoColors` palette (+ `SurfaceVariant`,
  `AccentInk`, `Brown`, `Cream`, `TextMuted`, `Border`) and `darkColorScheme`,
  `Shapes`, applied via a new `WojoTheme` (`Theme.kt`) in `MainActivity`.
- [x] **21.5** Android surfaces: `PlayerBar` (art tile, filled play button, pill
  role badge), `LandingScreen` (rounded card, pill segmented tabs, rounded role
  options, accent-ink button text), `ParticipantsSheet` (brown moderator color).
- [x] **21.6** Verified: web `npm run build` + lint clean; Android
  `:app:compileDebugKotlin` BUILD SUCCESSFUL.
- [x] **21.7** Docs: DESIGN.md "Design System" section (palette + principles +
  implementation).

## Section 22 - UI refinement: old-money palette, cat logo, Aero player

Follow-up polish after the first revamp (the lavender palette didn't land).

- [x] **22.1** Palette: replaced the lavender/purple theme with an "old money"
  scheme — cream + camel-brown + dusty rose + brass, muted burgundy/sage.
  Web tokens in `index.css` (dark + light); Android `WojoColors.kt` + `darkColorScheme`.
- [x] **22.2** Logo: new cute cat-with-headphones mark. Web `favicon.svg` + new
  `logo.svg`; Android `ic_cat_headphones.xml`, `ic_launcher_foreground.xml`
  (adaptive-icon safe-zone group) and `ic_launcher_background.xml`. Wired into the
  landing + room headers (web) and the app icon (Android).
- [x] **22.3** Aero player: web `.aero` surface (heavy blur + top sheen + inner
  highlight) applied to `WalkmanPlayer`; Android `PlayerBar` rebuilt as a glass
  panel (vertical gradient + top sheen + border) with a rose-gradient play button.
- [x] **22.4** Verified: web `npm run build` + lint clean; Android
  `:app:compileDebugKotlin` BUILD SUCCESSFUL.

## Section 23 - Roadmap: Themes (multi-theme support)

Keep the palette swappable so more themes can be added later (web + Android).

- [x] **23.1** Web foundation: theme tokens now live under `:root[data-theme="..."]`
  blocks in `index.css` (`mocha` default; parked: `rose-camel`, `sage-brass`,
  `champagne`). `client/src/utils/theme.js`
  (`getTheme`/`applyTheme`/`setTheme`/`initTheme`, persisted in localStorage) and
  `main.jsx` applies the saved theme on startup. Components never change — only
  tokens.
- [x] **23.2** Web: theme picker (landing + room) wired to `setTheme` — done in
  Section 26 (compact palette icon → popover).
- [x] **23.3** Android: `WojoTheme` derives from a live palette, the choice is
  persisted, and a picker exists — done in Section 26.
- [x] **23.4** Candidate palettes: superseded by Section 26 (10 themes, Midnight
  Aero default).
- [x] **23.5** Note: theme is per-client (local preference), not synced across the
  room.

## Section 24 - Default theme -> Warm Mocha (Aero)

- [x] **24.1** Default palette = **Warm Mocha** (#1F1B16 base, #8B5E3C brown,
  #D4A373 tan accent, #F8F1E7 cream) on web (`:root` in `index.css`) and Android
  (`WojoColors`). The palette is a single config token block — edit it to re-skin.
- [x] **24.2** Parked palettes kept in code for the future theme picker: Rose &
  Camel, Sage & Brass, Champagne (`data-theme="..."`). Aero colour directions
  noted for later: Midnight (subtle purple), Champagne (warm light), Silver Blue.
- [x] **24.3** Aero UI: solid dark neutral app background; frosted-glass player
  (translucent fill, thin white border 12–18%, 20–30px blur, ~22px radius, top
  sheen); mostly monochrome controls with a subtle accent play button; opaque,
  sharp album artwork. Web `.aero` surface; Android `PlayerBar` glass panel.
- [x] **24.4** Logo recoloured to the Mocha palette.
- [x] **24.5** Verified: web `npm run build` + lint clean; Android
  `:app:compileDebugKotlin` BUILD SUCCESSFUL.
- [x] **24.6** Aero backdrop: the current song's album art becomes a blurred,
  darkened background (`body::after`, driven by `--wallpaper` from `Room.jsx` /
  `utils/artwork.js`), giving the glass real colour to blur. When a song has no
  artwork it falls back to a **per-palette default wallpaper** (mesh gradient,
  one per theme). Android gets an ambient gradient backdrop in `RoomScreen`.
- [x] **24.7** Android now-playing art backdrop — done in Section 26 (a
  dependency-free bitmap loader decodes the thumbnail tiny and draws it as a
  blur; no Coil needed). Uploaded/GDrive/local songs still have no artwork, so
  they use the per-palette wallpaper (embedded ID3 art is Section 25).

## Section 25 - Roadmap: album art for uploaded / local songs (planned, NOT implemented)

Today only YouTube songs have artwork (the 11-char video id gives us
`i.ytimg.com/vi/<id>/hqdefault.jpg`). Uploaded files, Google Drive files and
Local-Play files show no art, so the player falls back to the theme wallpaper.

- [ ] **25.1** Extract embedded artwork from uploaded audio files (ID3 APIC for
  MP3, `covr` atom for M4A, Vorbis comments for FLAC/OGG) server-side at upload
  time and store it next to the file (e.g. `<id>.art.jpg`).
- [ ] **25.2** Expose the art through the existing static path (e.g.
  `/art/<songId>.jpg`) and set `song.thumbnail` / a new `song.artworkUrl` so the
  web player, wallpaper picker and Android client pick it up automatically
  (`client/src/utils/artwork.js` already prefers `song.thumbnail`).
- [ ] **25.3** Fallback when a file has no embedded art: let the uploader attach
  an image, or derive a deterministic gradient tile from the title so every
  queue row has a stable visual identity.
- [ ] **25.4** Android: load remote artwork (done — `rememberSongArtwork` in
  `ui/theme/RemoteArt.kt`) once the server exposes the art URL.
- [ ] **25.5** Cache/dedupe extracted art by content hash so re-uploads and
  duplicated tracks share one image.

## Section 26 - Midnight Aero themes + Aero UI (web done, Android done)

Replaced the single Warm Mocha palette with a 10-theme system shared by both
clients (same ids/labels/accents, so a theme looks identical on web and Android).
Default: **Midnight Aero**. Themes: Midnight Aero, Mocha, Aurora, Ocean, Ember,
Sunset, Purple, Forest, Noir, Champagne (light).

- [x] **26.1** Web tokens: `:root[data-theme="..."]` blocks in
  `client/src/index.css`; `utils/theme.js` registry (with the 3 accent dots);
  `hooks/useTheme.js`; instant-apply `ThemePicker`; compact `ThemeMenu` popover
  on the landing page and in the room top bar. Persisted in localStorage.
- [x] **26.2** Web wallpapers: per-theme SVG landscapes
  (`client/public/wallpapers/*.svg`), a three-layer backdrop (landscape · blurred
  album art · atmosphere/vignette) with crossfade; the landscape is always present
  in the room with the album art blended over it.
- [x] **26.3** Web glass: ~40px backdrop blur with a ~0.45 tint and a fine grain
  layer; translucent blurred modal scrims; theme-aware cat logo (dark tile ·
  light fur · dark ink · gold accent).
- [x] **26.4** Android tokens: `theme/WojoPalette.kt` (10 palettes, semi-transparent
  panel glass), `WojoColors` backed by live snapshot state (every existing call
  site unchanged), `WojoTheme` derived from it, `SessionStore` persistence applied
  in `MainActivity` with no flash.
- [x] **26.5** Android UI: `ThemePicker`/`ThemeDialog` + `ThemeButton` on the
  landing page and room top bar; `CatLogo` drawn on a Canvas; `WojoBackdrop`
  (wallpaper blobs + theme-tinted ridgelines + vignette + blurred album art via
  `ui/theme/RemoteArt.kt`, no extra dependency).
- [x] **26.6** Android player parity: per-device volume / shuffle / repeat in
  `PlayerBar`, persisted; shuffle and repeat-one drive the controller's
  end-of-track behaviour, matching the web player.
- [x] **26.7** Verified: web `npm run build` + lint clean; Android
  `:app:assembleDebug` BUILD SUCCESSFUL.
- [x] **26.8** Android Aero parity pass: native per-theme landscape scenes drawn
  for portrait (`ui/theme/Wallpaper.kt`), frosted glass panels that blur a copy of
  the scenery they sit on (`ui/theme/Glass.kt` — Compose has no backdrop-filter),
  and an icon-based player (Material Rounded transport icons, a 66dp accent play
  button with a soft glow, album-art tile) replacing the emoji controls. Sheets
  are more translucent so the scenery shows through.
- [ ] **26.9** Follow-up: real backdrop blur needs API 31+ (below that the glass
  is clear rather than frosted), and a vector renderer would let Android reuse the
  web SVG scenes verbatim instead of the re-drawn native ones.

## Section 27 - Roadmap: mobile UI/UX improvements (mobile browser + Android app)

Planned, NOT implemented — except 27.0, which has already landed.

- [x] **27.0** Opened panes now block the background and hold focus. The ambient
  glass tint was ~0.46, so the wallpaper *and* the player bled straight through
  the queue / search / chat / people / add-song surfaces. Panes now use a
  near-opaque frosted surface instead: `--pane-bg` + a `.pane` class on web
  (`client/src/index.css`, applied in `Room.jsx` + `SourceSelector`), and
  `Modifier.wojoPane(...)` on Android (`ui/theme/Glass.kt`, applied to the five
  sheet roots). Mobile web drawers also get a blurred scrim so focus moves to the
  pane.
- [ ] **27.1** Mobile browser layout: single column with the player as a docked
  bottom bar; queue / search / chat / people open as full-height sheets rather
  than the desktop split; the theme popover anchored so it fits a narrow screen;
  honour safe-area insets (notch / home indicator).
- [ ] **27.2** Touch ergonomics: minimum 44dp tap targets, thumb-reachable
  transport, no hover-only affordances, no accidental seek while scrolling, and
  a scrollable panel area that never traps the page.
- [ ] **27.3** Android UX: bottom-sheet player, swipe between queue / chat /
  people, correct back-gesture behaviour (close sheet before leaving the room),
  haptics on transport actions, and richer media-notification + lock-screen
  controls (artwork, next/prev).
- [ ] **27.4** Shared visual polish: one spacing/typography scale, consistent
  motion timings, real empty and loading states, and friendlier error copy.
- [ ] **27.5** Wide screens: verify the two-pane layout returns on tablets and
  landscape on both clients, and that the expanded player never covers content.
- [ ] **27.6** Accessibility + performance: contrast audit of text over glass,
  dynamic-type support, content descriptions on icon buttons, and keeping the
  blurred glass cheap on low-end devices (cache the scene, drop the blur radius
  when needed).

## Section 28 - Roadmap: play your own local file without waiting for a peer

Planned, NOT implemented. Today a Local Play item is keyed by a content
fingerprint and stays **held** until two distinct participants provide the same
file (`server/rooms.js`: `item.held = item.providerCount < 2`), because each peer
plays their own copy in sync. So if you pick a local file and nobody else has it,
you cannot hear your own track at all.

- [ ] **28.1** Let the provider listen immediately: when you provide a local file,
  start playing it on your device straight away instead of sitting on "held".
- [ ] **28.2** Pick the room contract: (a) **private solo listen** that never
  touches the shared `playerState`; (b) **play now, sync later** — hand over to
  the synced player at the same position the moment a second provider matches; or
  (c) relax the two-provider rule to one while you are the only participant.
- [ ] **28.3** UI: a clear "Play on this device" action and a
  "Waiting for a match — playing locally" state on the queue row, plus an
  obvious indicator that other listeners cannot hear it.
- [ ] **28.4** Single engine: solo local playback must cleanly pause / hand over
  the synced engine (never two audio sources at once) and must not desync the
  room when it ends.
- [ ] **28.5** Keep the fingerprint match so a peer who joins later can still
  upgrade solo playback to a synced queue item, and define what happens when you
  leave the room mid-solo.
- [ ] **28.6** Show a "solo" badge on the player card while in private playback.

## Section 29 - Sleep timer / stop-at (web + Android done)

A host-only timer that stops playback for the whole room: either after N minutes
("sleep in 30 min") or at a chosen point inside the current song ("stop at 1:30").

- [x] **29.1** Server: `player:sleep` / `player:sleepCancel` (host only — admin or
  moderator). Both modes resolve to a single absolute `stopAt`, stored on
  `playerState.sleep` and enforced by a server-side timeout, so every listener
  stops at the same instant. Broadcasts the new state plus a system chat line.
  A `position` timer is dropped when the track changes; a `duration` timer keeps
  running. Timers are cleared when the room empties.
- [x] **29.2** Web UI: a moon button in the player card opens an inline panel with
  5 / 15 / 30 / 60 min presets, a `mm:ss` ("stop at") field and Cancel, and a live
  countdown chip in the status row while the timer is armed.
- [x] **29.3** Verified end-to-end against a local server: the position timer stops
  playback by itself (target 3s → stopped at ~2.6s of playback), out-of-range
  input is rejected, cancel clears the timer, and listeners are refused.
- [x] **29.4** Android: moon button in `PlayerBar` opening a menu (5 / 15 / 30 / 60
  min presets, "Stop at a time…" via a dialog, Cancel) with a live countdown and a
  transient error line; `sleep` added to the `PlayerState` model plus
  `setSleepDuration` / `setSleepPosition` / `cancelSleep` on `SocketClient`.
- [ ] **29.5** Follow-up: add a "stop after this song" preset, and note timers are
  in-memory only (a server restart drops an armed timer).
















