import React, { useState, useRef, useEffect } from 'react';
import WalkmanPlayer from '../components/WalkmanPlayer';
import YtIframePlayer from '../components/YtIframePlayer';
import SourceSelector from '../components/SourceSelector';
import QueuePanel from '../components/QueuePanel';
import Chat from '../components/Chat';
import Participants from '../components/Participants';
import SearchPanel from '../components/SearchPanel';
import CatLogo from '../components/CatLogo';
import Wallpaper from '../components/Wallpaper';
import ThemeMenu from '../components/ThemeMenu';
import { getLocalObjectUrl, hasLocalFile } from '../utils/localFiles';
import { songArtworkUrl } from '../utils/artwork';
import { accentFromImage, applyAccent } from '../utils/accent';
import { useTheme } from '../hooks/useTheme';

// Extract an 11-char video id from any common YouTube URL shape
const extractYtId = (url) => {
  if (!url) return null;
  const m = String(url).match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
};

// YouTube songs with a resolvable videoId are played via the IFrame Player
// API instead of the <audio> element (no server download / bot-check).
const resolveYtVideoId = (song) => {
  if (!song || song.source !== 'youtube') return null;
  return song.videoId || extractYtId(song.url);
};

// Compute the LIVE expected position from server state. playerState.position
// is only stored at play/pause/seek/song-change broadcasts; while playing,
// extrapolate with (now - lastUpdated) so drift checks compare real time
// against real time instead of yanking playback back to a stale value.
const livePosition = (ps) => {
  if (!ps) return 0;
  const base = ps.position || 0;
  if (!ps.isPlaying || !ps.lastUpdated) return base;
  return base + Math.max(0, (Date.now() - ps.lastUpdated) / 1000);
};

export default function Room({ socket, onLeave }) {
  const [showSourceModal, setShowSourceModal] = useState(false);

  // ---- YouTube IFrame engine state ----
  const ytRef = useRef(null); // imperative handle: play/pause/seek/getPosition/getDuration
  const [ytReady, setYtReady] = useState(false);       // YT.Player created & usable
  const [ytState, setYtState] = useState(-1);          // -1 unstarted, 1 playing, 2 paused, 3 buffering, 0 ended
  const [ytError, setYtError] = useState(null);        // iframe player error code (101/150 = embed-restricted)
  const [showVideo, setShowVideo] = useState(false);   // per-user video on/off (audio never stops)
  const [_needsTapToJoin, setNeedsTapToJoin] = useState(false); // autoplay blocked -> user must gesture

  const audioRef = useRef(null);
  const progressIntervalRef = useRef(null);
  const syncIntervalRef = useRef(null);
    const [localPosition, setLocalPosition] = useState(0);
  const [_audioReady, setAudioReady] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  const [showMobileQueue, setShowMobileQueue] = useState(false);
  const [showMobileParticipants, setShowMobileParticipants] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false); // mobile search drawer
  // Desktop collapsible panels: each independently toggleable.
  // Default: queue open, search closed, chat open.
  const [collapsed, setCollapsed] = useState({ queue: false, search: true, chat: false });
  const toggleCollapsed = (panel) => setCollapsed((prev) => ({ ...prev, [panel]: !prev[panel] }));

  // Aero player preferences (client-side, remembered per browser).
  const [volume, setVolume] = useState(() => {
    try { const v = localStorage.getItem('wojo:volume'); return v === null ? 1 : Number(v); } catch { return 1; }
  });
  const [shuffle, setShuffle] = useState(() => {
    try { return localStorage.getItem('wojo:shuffle') === '1'; } catch { return false; }
  });
  const [repeat, setRepeat] = useState(() => {
    try { return localStorage.getItem('wojo:repeat') || 'off'; } catch { return 'off'; }
  });

  useEffect(() => { try { localStorage.setItem('wojo:volume', String(volume)); } catch { /* ignore */ } }, [volume]);
  useEffect(() => { try { localStorage.setItem('wojo:shuffle', shuffle ? '1' : '0'); } catch { /* ignore */ } }, [shuffle]);
  useEffect(() => { try { localStorage.setItem('wojo:repeat', repeat); } catch { /* ignore */ } }, [repeat]);

  const cycleRepeat = () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));

  // Track viewport size reactively so layout responds to resizes
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

    const { playerState, queue, participants, myInfo, roomId, isConnected } = socket;
  const currentSong = playerState?.currentSong;

  // Aero backdrop: the current song's album art crossfades in as the wallpaper
  // (falls back to the theme's default wallpaper when a song has no artwork).
  const artworkUrl = songArtworkUrl(currentSong);

  // Dynamic accent: derive a muted accent from the artwork. Cross-origin
  // thumbnails that block canvas reads simply resolve null and the theme's own
  // accent stays in place.
  useEffect(() => {
    let cancelled = false;
    if (!artworkUrl) { applyAccent(null); return undefined; }
    accentFromImage(artworkUrl).then((palette) => {
      if (!cancelled) applyAccent(palette);
    });
    return () => { cancelled = true; };
  }, [artworkUrl]);

  // Restore the theme accent when leaving the room.
  useEffect(() => () => applyAccent(null), []);

  // Switching the theme drops any artwork accent override so the new theme's
  // own accent shows through (until the next song re-derives one).
  const [theme] = useTheme();
  useEffect(() => { applyAccent(null); }, [theme]);

    // Active playback engine: 'yt' (IFrame API) or 'audio' (local/gdrive/legacy)
  // On mobile, prefer the <audio> element when the server has extracted a
  // YouTube audio stream (background playback support). Desktop always uses
  // the iframe since it handles background tabs fine.
  const ytVideoId = resolveYtVideoId(currentSong);
  const preferAudioStream = isMobile && currentSong?.streamUrl && currentSong?.isYouTubeStream;
  const isYtMode = Boolean(ytVideoId) && !preferAudioStream;

  // Resume playback when tab becomes visible: the browser may pause the
  // YouTube iframe or <audio> element when the tab is hidden (especially
  // on mobile). When the user returns, check if the server says it should
  // be playing but the local player is paused, and resume + seek to the
  // live expected position.
  useEffect(() => {
    let retryTimer = null;

    const resume = () => {
      if (!playerState?.isPlaying) return;

      // Never yank playback backwards for small drift. Only correct when the
      // local player is genuinely out of sync (> 2s) or the browser paused /
      // stalled it while the tab was hidden.
      const expected = livePosition(playerState);

      if (isYtMode && ytRef.current) {
        const s = ytRef.current.getPlayerState?.();
        const playing = s === 1 || s === 3;
        const t = ytRef.current.getPosition?.() || 0;
        if (!playing) ytRef.current.play();
        if (t > 0 && Math.abs(t - expected) > 2) ytRef.current.seek(expected);
      } else if (audioRef.current) {
        const audio = audioRef.current;
        if (audio.paused) {
          if (Math.abs((audio.currentTime || 0) - expected) > 2) {
            audio.currentTime = expected;
          }
          audio.play().catch(err => console.error('Visibility resume error:', err));
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      resume();
      // Retry once shortly after: the YouTube iframe may need a moment to wake
      // up after the tab becomes visible.
      retryTimer = setTimeout(resume, 750);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearTimeout(retryTimer);
    };
  }, [playerState?.isPlaying, playerState?.currentSong?.id, playerState?.position, playerState?.lastUpdated, isYtMode, ytReady]);

  // Recovery interval: while the tab is visible and server says playing,
  // check every 2 s that the YT player hasn't silently paused/stalled
  // (mobile Chrome can freeze the iframe without changing its state).
  useEffect(() => {
    if (!playerState?.isPlaying) return;

    const interval = setInterval(() => {
      if (document.hidden) return;
      if (!playerState?.isPlaying) return;

      if (isYtMode && ytRef.current) {
        const s = ytRef.current.getPlayerState();
        // 1 = playing, 3 = buffering; anything else while server says
        // playing means the player is stuck
        if (s !== 1 && s !== 3) {
          const t = ytRef.current.getPosition?.() || 0;
          const expected = livePosition(playerState);
          if (t > 0 && Math.abs(t - expected) > 2) ytRef.current.seek(expected);
          ytRef.current.play();
        }
      } else if (audioRef.current?.paused) {
        const audio = audioRef.current;
        const expected = livePosition(playerState);
        if (Math.abs((audio.currentTime || 0) - expected) > 2) audio.currentTime = expected;
        audio.play().catch(() => {});
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [playerState?.isPlaying, playerState?.currentSong?.id, playerState?.position, playerState?.lastUpdated, isYtMode, ytReady]);

  // Capture the start position exactly when the YT song changes (render-time,
  // so <YtIframePlayer> loads once with the right startSeconds instead of
  // reloading when later position updates arrive).
  const ytStartAtRef = useRef(0);
  const prevYtIdRef = useRef(null);
  if (ytVideoId !== prevYtIdRef.current) {
      prevYtIdRef.current = ytVideoId;
      ytStartAtRef.current = playerState?.position || 0;
    }
  const ytStartAt = ytStartAtRef.current;

  // Reset per-video YT flags when the song changes
  useEffect(() => {
    setYtError(null);
    setYtState(-1);
    setNeedsTapToJoin(false);
  }, [ytVideoId]);

  // Determine if I can control playback
  const canControl = myInfo && (myInfo.role === 'admin' || myInfo.role === 'moderator');

  // Keep the active engine's volume in sync with the local preference.
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (ytReady && ytRef.current?.setVolume) ytRef.current.setVolume(volume);
  }, [ytReady, volume]);

  // Track-end behaviour honours the local shuffle / repeat preferences for the
  // controlling client (everyone else follows the broadcast). Kept in a ref so
  // the engine callbacks always see the latest values.
  const endedRef = useRef(null);
  const handleTrackEnded = () => {
    if (!canControl) return;
    if (repeat === 'one') { socket.seek(0); socket.play(); return; }
    if (shuffle && queue && queue.length > 1) {
      const currentIndex = playerState?.currentIndex ?? -1;
      const candidates = queue.map((_, i) => i).filter((i) => i !== currentIndex);
      const idx = candidates[Math.floor(Math.random() * candidates.length)];
      if (idx !== undefined) { socket.playFromQueue(idx); return; }
    }
    socket.nextTrack();
  };
  endedRef.current = handleTrackEnded;

  // Copy room ID to clipboard
  const copyRoomId = () => {
    const shareUrl = `${window.location.origin}?join=${roomId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const getSongUrl = (song) => {
    if (!song) return null;
    // Local Play: play this device's own copy of the file.
    if (song.source === 'local-device') {
      return getLocalObjectUrl(song.mediaKey);
    }
    if (song.streamUrl) {
      if (song.streamUrl.startsWith('http')) return song.streamUrl;
      return `${window.location.origin}${song.streamUrl}`;
    }
    if (song.url) {
      if (song.url.startsWith('blob:')) return song.url;
      if (song.url.startsWith('http')) return song.url;
      if (song.url.startsWith('/uploads/')) return `${window.location.origin}${song.url}`;
    }
    return null;
  };

  // ---- AUDIO SYNC LOGIC ----

    // When player state changes from server, react accordingly
  useEffect(() => {
    if (!playerState) return;

    const { isPlaying, position, currentSong: serverSong } = playerState;

    if (!serverSong) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      setAudioReady(false);
      return;
    }

    const ytId = resolveYtVideoId(serverSong);

    // Use the IFrame unless this client prefers the extracted audio stream
    // (mobile, for background playback). Gating here is what lets the engine
    // switch to <audio> once the server publishes streamUrl mid-song.
    if (ytId && !preferAudioStream) {
          // ---- YOUTUBE IFRAME ENGINE ----
          // Stop the <audio> engine when YouTube takes over, otherwise a
          // previously-playing local/upload song keeps sounding underneath.
          if (audioRef.current && !audioRef.current.paused) {
            audioRef.current.pause();
          }
          // Loading happens via the videoId/startAt props on <YtIframePlayer>.
          // play/pause only after the player is ready; drift-correct above 2s
          // against the LIVE expected position (never against the stale stored
          // one, which would jump playback back on every effect re-run).
          if (ytReady && ytRef.current) {
            if (isPlaying) {
              ytRef.current.play();
            } else {
              ytRef.current.pause();
            }
            const t = ytRef.current.getPosition();
            const expected = livePosition(playerState);
            if (t > 0 && Math.abs(t - expected) > 2) {
              ytRef.current.seek(expected);
            }
          }
          return;
        }

    // ---- <audio> ENGINE (local / gdrive / legacy youtube) ----
    if (!audioRef.current) return;
    const audio = audioRef.current;

    // Build the audio source URL
    const songUrl = getSongUrl(serverSong);
    if (!songUrl) return;

    const currentSrc = audio.currentSrc || '';
    if (!currentSrc.includes(songUrl)) {
      // New song
      audio.src = songUrl;
      audio.currentTime = livePosition(playerState);
      audio.load();
      setAudioReady(false);
    }

    if (isPlaying && audio.paused) {
      audio.play().catch(err => console.error('Play error:', err));
    } else if (!isPlaying && !audio.paused) {
      audio.pause();
    }

    // Sync position if drift is too large - against the LIVE expected
        // position (position + time since lastUpdated), so that seek broadcasts
        // and server corrections apply to everyone while playing, and stale
        // snapshots can never yank playback backwards.
        if (position !== undefined && !audio.paused) {
          const expected = livePosition(playerState);
          const drift = Math.abs(audio.currentTime - expected);
          if (drift > 2) {
            audio.currentTime = expected;
          }
        }
      }, [playerState?.currentSong?.id, playerState?.isPlaying, playerState?.position, ytReady, ytVideoId, preferAudioStream]);

    // Sync position when paused
  useEffect(() => {
    if (!playerState) return;
    if (playerState.isPlaying || playerState.position === undefined) return;

    if (isYtMode && ytReady && ytRef.current) {
      const t = ytRef.current.getPosition();
      if (Math.abs(t - playerState.position) > 1) {
        ytRef.current.seek(playerState.position);
      }
    } else if (audioRef.current) {
      audioRef.current.currentTime = playerState.position;
    }
  }, [playerState?.position, playerState?.isPlaying, isYtMode, ytReady, ytVideoId]);

  // Report progress periodically (only if I'm a controller)
  useEffect(() => {
    if (!canControl || !playerState?.isPlaying) {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
      return;
    }

        progressIntervalRef.current = setInterval(() => {
      if (document.hidden) return;
      if (isYtMode) {
        // 1 = playing, 3 = buffering (still reports time)
        const s = ytRef.current?.getPlayerState?.();
        if (s === 1 || s === 3) {
          const t = ytRef.current.getPosition();
          socket.reportProgress(t);
          setLocalPosition(t);
        }
      } else if (audioRef.current && !audioRef.current.paused) {
        socket.reportProgress(audioRef.current.currentTime);
        setLocalPosition(audioRef.current.currentTime);
      }
    }, 1000);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = null;
      }
    };
  }, [canControl, playerState?.isPlaying, playerState?.currentSong?.id, isYtMode]);

  // Regular sync check for non-controllers
  useEffect(() => {
    if (!playerState?.isPlaying || canControl) {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
      return;
    }

        syncIntervalRef.current = setInterval(() => {
      if (isYtMode) {
        const s = ytRef.current?.getPlayerState?.();
        if (s === 1 || s === 3) {
          socket.syncPosition(ytRef.current.getPosition(), Date.now());
        }
      } else if (audioRef.current && !audioRef.current.paused) {
        socket.syncPosition(audioRef.current.currentTime, Date.now());
      }
    }, 5000);

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
    };
  }, [playerState?.isPlaying, canControl, playerState?.currentSong?.id, isYtMode]);

    // Update local position display
  useEffect(() => {
    if (!playerState?.isPlaying) return;

    const interval = setInterval(() => {
      if (isYtMode) {
        const s = ytRef.current?.getPlayerState?.();
        if (s === 1 || s === 3) {
          setLocalPosition(ytRef.current.getPosition());
        }
      } else if (audioRef.current && !audioRef.current.paused) {
        setLocalPosition(audioRef.current.currentTime);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [playerState?.isPlaying, playerState?.currentSong?.id, isYtMode]);

  // Listen for seek/position changes
  useEffect(() => {
    if (!audioRef.current || !playerState) return;
    if (!playerState.isPlaying && playerState.position !== undefined) {
      setLocalPosition(playerState.position);
    }
  }, [playerState?.position]);

  const handleSeek = (e) => {
    if (!canControl) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const newTime = pos * getDuration();
    if (isYtMode && ytRef.current) {
      ytRef.current.seek(newTime);
    } else if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
    setLocalPosition(newTime);
    socket.seek(newTime);
  };

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

    const getDuration = () => {
    if (isYtMode && ytRef.current) {
      const d = ytRef.current.getDuration();
      return d && !isNaN(d) ? d : 0;
    }
    if (!audioRef.current || !audioRef.current.duration || isNaN(audioRef.current.duration)) return 0;
    return audioRef.current.duration;
  };

  const getProgressPercent = () => {
    const duration = getDuration();
    if (!duration) return 0;
    return (localPosition / duration) * 100;
  };

    return (
        <div style={{
          height: isMobile ? '100dvh' : '100vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          padding: '10px',
          maxWidth: '1400px',
          margin: '0 auto',
        }}>
            {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        preload="auto"
        onLoadedMetadata={() => setAudioReady(true)}
        onEnded={() => endedRef.current && endedRef.current()}
        onError={(e) => console.error('Audio error:', e.target.error)}
        style={{ display: 'none' }}
      />

      <Wallpaper artwork={artworkUrl} />

      {/* YouTube IFrame engine is mounted inside WalkmanPlayer's video
                section (always rendered -> audio never stops, video toggles). */}

            {/* Top Bar */}
      <div className="glass-panel" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 14px',
        marginBottom: '12px',
        flexWrap: 'wrap',
        gap: '10px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <CatLogo size={34} style={{ borderRadius: '9px' }} />
          <span style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>Wojo Music</span>
          {!isConnected && (
            <span className="chip" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>● Disconnected</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="chip" style={{ letterSpacing: '2px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {roomId}
          </span>
          <button className="btn" onClick={copyRoomId} style={{ padding: '7px 14px', fontSize: '13px' }} title="Copy invite link">
            {copied ? '✓ Copied' : '🔗 Share'}
          </button>
          <button className="btn danger" onClick={onLeave} style={{ padding: '7px 14px', fontSize: '13px' }}>
            Leave
          </button>
          <ThemeMenu />
        </div>
      </div>

      {/* Main Content */}
                  <div style={{
        display: 'flex',
        gap: '10px',
        flex: 1,
        minHeight: 0,
        flexDirection: isMobile ? 'column' : 'row',
      }}>
        {/* Left Column - Player */}
                <div style={{
                  flex: isMobile ? '0 0 auto' : '1 1 60%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  // Let the column shrink (so it can never push the right-hand
                  // panels off-screen) and scroll vertically if the player with
                  // an open video gets taller than the viewport.
                  minWidth: 0,
                  minHeight: 0,
                  overflow: isMobile ? 'visible' : 'auto',
                }}>
          {/* Walkman Player */}
          <WalkmanPlayer
            playerState={playerState}
            currentSong={currentSong}
            artwork={artworkUrl}
            isPlaying={playerState?.isPlaying}
            canControl={canControl}
            localPosition={localPosition}
            duration={getDuration()}
            progressPercent={getProgressPercent()}
            formatTime={formatTime}
            onPlay={() => socket.play()}
            onPause={() => socket.pause()}
            onNext={() => socket.nextTrack()}
            onPrev={() => socket.prevTrack()}
            onSeek={handleSeek}
            onAddSource={() => setShowSourceModal(true)}
            compact={showVideo}
            myInfo={myInfo}
            volume={volume}
            onVolumeChange={setVolume}
            shuffle={shuffle}
            onToggleShuffle={() => setShuffle((s) => !s)}
            repeat={repeat}
            onCycleRepeat={cycleRepeat}
            queueOpen={isMobile ? false : !collapsed.queue}
            onToggleQueue={isMobile ? () => setShowMobileQueue(true) : () => toggleCollapsed('queue')}
            queueCount={queue?.length || 0}
            sleep={playerState?.sleep || null}
            onSetSleep={socket.setSleep}
            onCancelSleep={socket.cancelSleep}
            videoSlot={isYtMode ? (
              <YtIframePlayer
                ref={ytRef}
                videoId={ytVideoId}
                startAt={ytStartAt}
                onReady={() => setYtReady(true)}
                onStateChange={(s) => setYtState(s)}
                onEnded={() => endedRef.current && endedRef.current()}
                onError={(code) => setYtError(code)}
              />
            ) : null}
            showVideo={showVideo && !ytError}
            onToggleVideo={isYtMode && !ytError ? () => setShowVideo(v => !v) : undefined}
          />

          {/* Local Play: this device hasn't selected the file yet */}
          {currentSong?.source === 'local-device' && !hasLocalFile(currentSong.mediaKey) && (
            <div style={{
              marginTop: '10px',
              padding: '10px',
              background: 'rgba(124,107,168,0.15)',
              border: '1px solid var(--accent)',
              borderRadius: '6px',
              color: 'var(--text-secondary)',
              fontSize: '13px',
              textAlign: 'center',
            }}>
              📱 This song plays from each listener's own device. Open <strong>Add Song → Local Play</strong> and pick "{currentSong.title}" to join in.
            </div>
          )}

          {/* YouTube video toggle lives in the walkman's status row
                        (left of "Add Song") */}

                    {/* YouTube status banners: loading / tap-to-join / embed-restricted */}
          {isYtMode && ytError !== null && (
            <div className="glass-panel" style={{
              padding: '10px 14px', fontSize: '13px',
              display: 'flex', alignItems: 'center', gap: '10px',
              flexWrap: 'wrap',
              color: 'var(--text-secondary)',
            }}>
              <span>
                ⚠ This video blocks playback inside other apps (YouTube embed
                error {ytError}) — that is the video owner's setting, not a Wojo
                issue. Try a different song, or open it on YouTube.
              </span>
              <a
                href={`https://www.youtube.com/watch?v=${ytVideoId}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--accent)' }}
              >
                Watch on YouTube ↗
              </a>
            </div>
          )}
          {isYtMode && !ytError && playerState?.isPlaying && (
            !ytReady ? (
              <div className="glass-panel" style={{ padding: '8px 14px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                ⏳ Loading YouTube player…
              </div>
            ) : (ytState === -1 || ytState === 5) && (
              <button
                className="walkman-btn primary"
                onClick={() => {
                  setNeedsTapToJoin(false);
                  ytRef.current?.play?.();
                }}
                style={{ padding: '10px 16px', fontSize: '14px', fontWeight: 'bold' }}
              >
                ▶ Tap to join playback
              </button>
            )
          )}

          {/* Source Selector (shown when active) */}
          {showSourceModal && (
            <SourceSelector
              socket={socket}
              onClose={() => setShowSourceModal(false)}
              queue={queue}
            />
          )}

          {/* Mobile: queue, search & participants badges */}
          {isMobile && (
            <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
              <button
                className="walkman-btn"
                style={{ flex: 1, fontSize: '12px', padding: '8px', position: 'relative' }}
                onClick={() => setShowMobileQueue(true)}
              >
                📋 Queue
                {queue?.length > 0 && (
                  <span style={{
                    position: 'absolute', top: '-4px', right: '-4px',
                    background: 'var(--accent)', color: '#1a1a1a',
                    borderRadius: '50%', width: '18px', height: '18px',
                    fontSize: '11px', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    {queue.length}
                  </span>
                )}
              </button>
              <button
                className="walkman-btn"
                style={{ flex: 1, fontSize: '12px', padding: '8px', position: 'relative' }}
                onClick={() => setShowMobileSearch(true)}
              >
                🔍 Search
              </button>
              <button
                className="walkman-btn"
                style={{ flex: 1, fontSize: '12px', padding: '8px', position: 'relative' }}
                onClick={() => setShowMobileParticipants(true)}
              >
                👥 People
                {participants?.length > 0 && (
                  <span style={{
                    position: 'absolute', top: '-4px', right: '-4px',
                    background: 'var(--accent)', color: '#1a1a1a',
                    borderRadius: '50%', width: '18px', height: '18px',
                    fontSize: '11px', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    {participants.length}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Mobile queue slide-up drawer */}
          {isMobile && showMobileQueue && (
            <div style={{
              position: 'fixed', inset: 0, zIndex: 1000,
              display: 'flex', flexDirection: 'column',
            }}>
              <div
                onClick={() => setShowMobileQueue(false)}
                style={{
                  flex: 1,
                  background: 'rgba(8, 9, 15, 0.5)',
                  backdropFilter: 'blur(6px)',
                  WebkitBackdropFilter: 'blur(6px)',
                }}
              />
              <div className="glass-panel pane" style={{
                borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
                padding: '16px', maxHeight: '70vh', overflow: 'auto',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong>Queue</strong>
                  <button className="walkman-btn" onClick={() => setShowMobileQueue(false)}>✕</button>
                </div>
                <QueuePanel
                  queue={queue}
                  currentIndex={playerState?.currentIndex}
                  myInfo={myInfo}
                  onRemove={(songId) => socket.removeFromQueue(songId)}
                  onReorder={(from, to) => socket.reorderQueue(from, to)}
                  onPlayFromQueue={(index) => socket.playFromQueue(index)}
                  canControl={canControl}
                  formatTime={formatTime}
                />
              </div>
            </div>
          )}

          {/* Mobile participants slide-up drawer */}
          {isMobile && showMobileParticipants && (
            <div style={{
              position: 'fixed', inset: 0, zIndex: 1000,
              display: 'flex', flexDirection: 'column',
            }}>
              <div
                onClick={() => setShowMobileParticipants(false)}
                style={{
                  flex: 1,
                  background: 'rgba(8, 9, 15, 0.5)',
                  backdropFilter: 'blur(6px)',
                  WebkitBackdropFilter: 'blur(6px)',
                }}
              />
              <div className="glass-panel pane" style={{
                borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
                padding: '16px', maxHeight: '70vh', overflow: 'auto',
              }}>
                <Participants
                  participants={participants}
                  myInfo={myInfo}
                  onClose={() => setShowMobileParticipants(false)}
                />
              </div>
            </div>
          )}

          {/* Mobile search slide-up drawer */}
          {isMobile && showMobileSearch && (
            <div style={{
              position: 'fixed', inset: 0, zIndex: 1000,
              display: 'flex', flexDirection: 'column',
            }}>
              <div
                onClick={() => setShowMobileSearch(false)}
                style={{
                  flex: 1,
                  background: 'rgba(8, 9, 15, 0.5)',
                  backdropFilter: 'blur(6px)',
                  WebkitBackdropFilter: 'blur(6px)',
                }}
              />
              <div className="glass-panel pane" style={{
                borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
                padding: '16px', maxHeight: '80vh', overflow: 'auto',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong>🔍 Search YouTube</strong>
                  <button className="walkman-btn" onClick={() => setShowMobileSearch(false)}>✕</button>
                </div>
                <div style={{ height: '50vh' }}>
                  <SearchPanel socket={socket} />
                </div>
              </div>
            </div>
          )}
        </div>

                  {/* Right Column — Desktop: collapsible panels; Mobile: chat always visible */}
        <div style={{
          flex: isMobile ? 1 : '1 1 40%',
          display: 'flex',
          flexDirection: 'column',
          gap: isMobile ? '10px' : '4px',
          minWidth: isMobile ? 0 : '300px',
          minHeight: 0,
        }}>
          {/* Desktop: three collapsible panels (Queue / Search / Chat) */}
          {!isMobile && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minHeight: 0 }}>

              {/* ── Queue panel ── */}
              <div className="glass-panel pane" style={{
                flex: collapsed.queue ? '0 0 auto' : 1,
                display: 'flex', flexDirection: 'column',
                minHeight: 0, overflow: 'hidden',
              }}>
                <div
                  onClick={() => toggleCollapsed('queue')}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 10px', cursor: 'pointer', userSelect: 'none',
                    borderBottom: collapsed.queue ? 'none' : '1px solid var(--border)',
                    fontSize: '13px', fontWeight: 'bold', flexShrink: 0,
                  }}
                >
                  <span>📋 Queue
                    {queue.length > 0 && (
                      <span style={{
                        fontSize: '11px', color: 'var(--text-secondary)',
                        background: 'rgba(var(--accent-rgb),0.12)',
                        padding: '1px 6px', borderRadius: '10px',
                        marginLeft: '6px',
                      }}>
                        {(() => {
                          const diskCount = queue.filter(s => s.source === "local" || s.source === "gdrive").length;
                          const ytCount = queue.filter(s => s.source === "youtube").length;
                          return diskCount + "/20" + (ytCount > 0 ? " +" + ytCount + " stream" : "");
                        })()}
                      </span>
                    )}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {canControl && queue.length > 0 && (
                      <span style={{ fontSize: '10px', color: 'var(--text-secondary)', opacity: 0.6 }}>
                        drag to reorder
                      </span>
                    )}
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)', transition: 'transform 0.2s' }}>
                      {collapsed.queue ? '▶' : '▼'}
                    </span>
                  </span>
                </div>
                {!collapsed.queue && (
                  <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
                    <QueuePanel
                      queue={queue}
                      currentIndex={playerState?.currentIndex}
                      myInfo={myInfo}
                      onRemove={(songId) => socket.removeFromQueue(songId)}
                      onReorder={(from, to) => socket.reorderQueue(from, to)}
                      onPlayFromQueue={(index) => socket.playFromQueue(index)}
                      canControl={canControl}
                      formatTime={formatTime}
                    />
                  </div>
                )}
              </div>

              {/* ── Search panel ── */}
              <div className="glass-panel pane" style={{
                flex: collapsed.search ? '0 0 auto' : 1,
                display: 'flex', flexDirection: 'column',
                minHeight: 0, overflow: 'hidden',
              }}>
                <div
                  onClick={() => toggleCollapsed('search')}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 10px', cursor: 'pointer', userSelect: 'none',
                    borderBottom: collapsed.search ? 'none' : '1px solid var(--border)',
                    fontSize: '13px', fontWeight: 'bold', flexShrink: 0,
                  }}
                >
                  <span>🔍 Search</span>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', transition: 'transform 0.2s' }}>
                    {collapsed.search ? '▶' : '▼'}
                  </span>
                </div>
                {!collapsed.search && (
                  <div style={{ flex: 1, minHeight: 0, padding: '10px', overflow: 'hidden' }}>
                    <SearchPanel socket={socket} />
                  </div>
                )}
              </div>

              {/* ── Chat panel ── */}
              <div className="glass-panel pane" style={{
                flex: collapsed.chat ? '0 0 auto' : 1,
                display: 'flex', flexDirection: 'column',
                minHeight: 0, overflow: 'hidden',
              }}>
                <div
                  onClick={() => toggleCollapsed('chat')}
                  style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 10px', cursor: 'pointer', userSelect: 'none',
                    borderBottom: collapsed.chat ? 'none' : '1px solid var(--border)',
                    fontSize: '13px', fontWeight: 'bold', flexShrink: 0,
                  }}
                >
                  <span>💬 Chat</span>
                  <span style={{ fontSize: '10px', color: 'var(--text-secondary)', transition: 'transform 0.2s' }}>
                    {collapsed.chat ? '▶' : '▼'}
                  </span>
                </div>
                {!collapsed.chat && (
                  <div style={{ flex: 1, minHeight: 0 }}>
                    <Chat
                      messages={socket.chatMessages}
                      onSend={(msg) => socket.sendMessage(msg)}
                      myInfo={myInfo}
                      participants={participants}
                      showParticipants={showParticipants}
                      onToggleParticipants={() => setShowParticipants(!showParticipants)}
                    />
                  </div>
                )}
              </div>

            </div>
          )}

          {/* Mobile: chat always visible */}
          {isMobile && (
            <div className="glass-panel pane" style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              minHeight: 0, overflow: 'hidden',
            }}>
              <Chat
                messages={socket.chatMessages}
                onSend={(msg) => socket.sendMessage(msg)}
                myInfo={myInfo}
                participants={participants}
                showParticipants={showParticipants}
                onToggleParticipants={() => setShowParticipants(!showParticipants)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
