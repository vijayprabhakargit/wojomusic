import React, { useEffect, useState } from 'react';

const sourceLabel = (song) => {
  if (!song) return null;
  switch (song.source) {
    case 'youtube': return 'YouTube';
    case 'gdrive': return 'Drive';
    case 'local-device': return song.held ? 'Local · waiting' : 'Local · ready';
    default: return 'Upload';
  }
};

/** Accept "1:30", "90" or "1.5" and return seconds (or null). */
const parseTimeInput = (value) => {
  const raw = String(value || '').trim();
  if (!raw) return null;
  if (raw.includes(':')) {
    const [m, s] = raw.split(':');
    const mins = Number(m);
    const secs = Number(s);
    if (!Number.isFinite(mins) || !Number.isFinite(secs)) return null;
    return mins * 60 + secs;
  }
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
};

/* ---- minimalist outline icons ---- */
const I = {
  prev: (
    <>
      <path d="M6 5v14" />
      <path d="M19 5.5v13L9 12z" fill="currentColor" stroke="none" />
    </>
  ),
  next: (
    <>
      <path d="M18 5v14" />
      <path d="M5 5.5v13L15 12z" fill="currentColor" stroke="none" />
    </>
  ),
  play: <path d="M7 5.2v13.6L19 12z" fill="currentColor" stroke="none" />,
  pause: (
    <>
      <rect x="7" y="5" width="3.4" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.6" y="5" width="3.4" height="14" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  shuffle: (
    <>
      <path d="M16 3h5v5" />
      <path d="M21 3l-7.2 7.2" />
      <path d="M8 21H3v-5" />
      <path d="M3 21l7.2-7.2" />
      <path d="M21 16v5h-5" />
      <path d="M14.5 14.5 21 21" />
      <path d="M3 3l5.5 5.5" />
    </>
  ),
  repeat: (
    <>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 12V9a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 12v3a4 4 0 0 1-4 4H3" />
    </>
  ),
  volume: (
    <>
      <path d="M11 5 6.5 9H3v6h3.5L11 19z" />
      <path d="M15.5 8.6a5 5 0 0 1 0 6.8" />
      <path d="M18.4 5.8a9 9 0 0 1 0 12.4" />
    </>
  ),
  queue: (
    <>
      <path d="M4 6h11" />
      <path d="M4 12h11" />
      <path d="M4 18h7" />
      <path d="M16 16.5v-6l5 3z" fill="currentColor" stroke="none" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="13" height="12" rx="2.5" />
      <path d="M16 10.5 21 8v8l-5-2.5z" />
    </>
  ),
  sleep: <path d="M20.5 14.8A8.6 8.6 0 0 1 9.2 3.5a8.6 8.6 0 1 0 11.3 11.3z" />,
};

function Icon({ name, size = 20, active = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.1 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {I[name]}
    </svg>
  );
}

export default function WalkmanPlayer({
  _playerState,
  currentSong,
  isPlaying,
  canControl,
  localPosition,
  duration,
  progressPercent,
  formatTime,
  onPlay,
  onPause,
  onNext,
  onPrev,
  onSeek,
  onAddSource,
  myInfo,
  videoSlot,
  showVideo,
  onToggleVideo,
  compact,
  artwork,
  volume = 1,
  onVolumeChange,
  shuffle = false,
  onToggleShuffle,
  repeat = 'off',
  onCycleRepeat,
  queueOpen = false,
  onToggleQueue,
  queueCount = 0,
  sleep = null,
  onSetSleep,
  onCancelSleep,
}) {
  const initial = (currentSong?.title || '♪').trim().charAt(0).toUpperCase() || '♪';
  const artist = currentSong?.artist || currentSong?.channelTitle || currentSong?.uploader || '';
  const artSize = compact ? 104 : 160;
  const volPct = Math.round(Math.max(0, Math.min(1, volume)) * 100);

  // ── Sleep timer / stop-at ──
  const [sleepOpen, setSleepOpen] = useState(false);
  const [atInput, setAtInput] = useState('');
  const [sleepError, setSleepError] = useState('');
  const [, setTick] = useState(0);

  // Tick once a second while a timer is armed so the countdown stays live.
  useEffect(() => {
    if (!sleep) return undefined;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [sleep]);

  const sleepRemaining = sleep && sleep.stopAt ? Math.max(0, (sleep.stopAt - Date.now()) / 1000) : 0;

  const applySleep = async (payload) => {
    setSleepError('');
    const res = await onSetSleep?.(payload);
    if (res && res.success === false) {
      setSleepError(res.error || 'Could not set the timer');
      return;
    }
    setSleepOpen(false);
    setAtInput('');
  };

  const submitSleepAt = () => {
    const secs = parseTimeInput(atInput);
    if (secs == null || secs <= 0) {
      setSleepError('Enter a time like 1:30 or 90');
      return;
    }
    applySleep({ mode: 'position', position: secs });
  };

  return (
    <div className="aero player-panel player-in">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

        {/* Video screen — expands when shown, collapses to 1px (stays mounted) */}
        {videoSlot && (
          <div style={{
            width: '100%',
            borderRadius: 'var(--radius)',
            overflow: 'hidden',
            background: '#000',
            transition: 'opacity .25s ease',
            ...(showVideo ? {
              position: 'relative',
              // Expand vertically only: height is capped, width follows the 16:9
              // ratio and is centred so the video never widens the player past
              // its column or grows taller than the viewport.
              alignSelf: 'center',
              height: 'min(40vh, 420px)',
              aspectRatio: '16 / 9',
              maxWidth: '100%',
              opacity: 1,
              pointerEvents: 'auto',
              border: '1px solid var(--border)',
            } : {
              position: 'absolute',
              width: '1px',
              height: '1px',
              bottom: 0,
              left: 0,
              opacity: 0.01,
              pointerEvents: 'none',
            }),
          }}>
            {videoSlot}
          </div>
        )}

        {/* Now playing */}
        <div className="player-head">
          {!compact && (
            <div className="album-art" style={{ width: artSize, height: artSize }}>
              {artwork ? (
                <img key={artwork} src={artwork} alt="" referrerPolicy="no-referrer" />
              ) : (
                <div className="art-initial" style={{ fontSize: artSize * 0.34 }}>
                  {currentSong ? initial : '♪'}
                </div>
              )}
            </div>
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="player-eyebrow">
              {isPlaying ? 'Now Playing' : currentSong ? 'Paused' : 'Nothing playing'}
            </div>
            <div className="player-title" title={currentSong?.title}>
              {currentSong ? currentSong.title : 'Add songs to the queue'}
            </div>
            {artist && <div className="player-artist" title={artist}>{artist}</div>}
            <div className="player-tags">
              {currentSong?.addedBy && (
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  added by {currentSong.addedBy}
                </span>
              )}
              {currentSong && <span className="chip" style={{ padding: '2px 9px', fontSize: '10px' }}>{sourceLabel(currentSong)}</span>}
              {myInfo && <span className={`role-badge ${myInfo.role}`}>{myInfo.role}</span>}
            </div>
          </div>

          {isPlaying && (
            <div className="visualizer" aria-hidden="true">
              {Array.from({ length: 10 }).map((_, i) => <div key={i} className="visualizer-bar" />)}
            </div>
          )}
        </div>

        {/* Scrubber */}
        <div>
          <div
            className="progress-bar"
            onClick={canControl ? onSeek : undefined}
            style={{ cursor: canControl ? 'pointer' : 'default' }}
          >
            <div className="progress-bar-fill" style={{ width: `${Math.min(progressPercent, 100)}%` }} />
          </div>
          <div className="player-times">
            <span>{formatTime(localPosition)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Transport */}
        <div className="player-transport">
          <button
            type="button"
            className={`icon-btn ghost${shuffle ? ' active' : ''}`}
            onClick={onToggleShuffle}
            disabled={!onToggleShuffle}
            style={{ width: '42px', height: '42px' }}
            title={shuffle ? 'Shuffle on' : 'Shuffle off'}
            aria-pressed={shuffle}
          >
            <Icon name="shuffle" size={19} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onPrev}
            disabled={!canControl || !currentSong}
            style={{ width: '52px', height: '52px' }}
            title="Previous"
          >
            <Icon name="prev" size={22} />
          </button>

          <button
            type="button"
            className="icon-btn primary"
            onClick={isPlaying ? onPause : onPlay}
            disabled={!canControl}
            style={{ width: '72px', height: '72px' }}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            <Icon name={isPlaying ? 'pause' : 'play'} size={30} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onNext}
            disabled={!canControl || !currentSong}
            style={{ width: '52px', height: '52px' }}
            title="Next"
          >
            <Icon name="next" size={22} />
          </button>

          <button
            type="button"
            className={`icon-btn ghost${repeat !== 'off' ? ' active' : ''}`}
            onClick={onCycleRepeat}
            disabled={!onCycleRepeat}
            style={{ width: '42px', height: '42px', position: 'relative' }}
            title={repeat === 'one' ? 'Repeat one' : repeat === 'all' ? 'Repeat all' : 'Repeat off'}
            aria-pressed={repeat !== 'off'}
          >
            <Icon name="repeat" size={19} />
            {repeat === 'one' && (
              <span style={{
                position: 'absolute', top: '2px', right: '3px',
                fontSize: '9px', fontWeight: 800, lineHeight: 1,
                color: 'var(--accent)',
              }}>1</span>
            )}
          </button>
        </div>

        {/* Extra controls: volume + queue + add */}
        <div className="player-extra">
          <div className="volume">
            <button
              type="button"
              className="icon-btn ghost"
              style={{ width: '34px', height: '34px', border: 'none' }}
              onClick={() => onVolumeChange && onVolumeChange(volume > 0 ? 0 : 1)}
              title={volume > 0 ? 'Mute' : 'Unmute'}
            >
              <Icon name="volume" size={18} />
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={volPct}
              onChange={(e) => onVolumeChange && onVolumeChange(Number(e.target.value) / 100)}
              aria-label="Volume"
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className={`icon-btn ghost${sleep ? ' active' : ''}`}
              onClick={() => { setSleepOpen((o) => !o); setSleepError(''); }}
              disabled={!canControl || !onSetSleep}
              style={{ width: '42px', height: '42px' }}
              title={sleep ? 'Sleep timer active' : 'Sleep timer / stop at a time'}
              aria-pressed={!!sleep}
            >
              <Icon name="sleep" size={19} />
            </button>

            <button
              type="button"
              className={`icon-btn ghost${queueOpen ? ' active' : ''}`}
              onClick={onToggleQueue}
              disabled={!onToggleQueue}
              style={{ width: '42px', height: '42px', position: 'relative' }}
              title={queueOpen ? 'Hide queue' : 'Show queue'}
              aria-pressed={queueOpen}
            >
              <Icon name="queue" size={19} />
              {queueCount > 0 && (
                <span style={{
                  position: 'absolute', top: '-3px', right: '-3px',
                  minWidth: '16px', height: '16px', padding: '0 4px',
                  borderRadius: '999px', background: 'var(--accent)', color: 'var(--accent-ink)',
                  fontSize: '10px', fontWeight: 700, display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                }}>{queueCount}</span>
              )}
            </button>

            {onToggleVideo && (
              <button
                type="button"
                className={`icon-btn ghost${showVideo ? ' active' : ''}`}
                onClick={onToggleVideo}
                style={{ width: '42px', height: '42px' }}
                title={showVideo ? 'Hide the video screen' : 'Show the video screen (audio keeps playing)'}
                aria-pressed={showVideo}
              >
                <Icon name="video" size={19} />
              </button>
            )}

            <button className="btn primary" onClick={onAddSource} style={{ padding: '9px 18px', fontSize: '13px' }}>
              ＋ Add song
            </button>
          </div>
        </div>

        {/* Sleep timer / stop-at panel (host only) */}
        {sleepOpen && canControl && (
          <div className="sleep-panel">
            <div className="sleep-head">
              <span>Stop playback</span>
              {sleep && (
                <span className="sleep-count">
                  {sleep.mode === 'position' ? 'at song time ' : 'in '}
                  {formatTime(sleepRemaining)}
                </span>
              )}
            </div>

            <div className="sleep-chips">
              {[5, 15, 30, 60].map((m) => (
                <button key={m} type="button" onClick={() => applySleep({ mode: 'duration', minutes: m })}>
                  {m} min
                </button>
              ))}
            </div>

            <div className="sleep-row">
              <span>At</span>
              <input
                className="walkman-input"
                placeholder="mm:ss"
                value={atInput}
                onChange={(e) => setAtInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submitSleepAt(); }}
                style={{ flex: 1, padding: '8px 10px', fontSize: '13px' }}
              />
              <button
                type="button"
                className="btn"
                onClick={submitSleepAt}
                disabled={!currentSong}
                style={{ padding: '8px 14px', fontSize: '13px' }}
              >
                Set
              </button>
            </div>

            {sleep && (
              <button
                type="button"
                className="btn danger"
                onClick={async () => { await onCancelSleep?.(); setSleepOpen(false); }}
                style={{ padding: '8px 14px', fontSize: '13px' }}
              >
                Cancel timer
              </button>
            )}

            {sleepError && <div className="sleep-error">{sleepError}</div>}
          </div>
        )}

        {/* Status */}
        <div className="player-status">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className={`status-dot ${isPlaying ? 'on' : 'off'}`} />
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {isPlaying ? 'Playing' : currentSong ? 'Paused' : 'Ready'}
            </span>
            {sleep && (
              <span className="chip sleep-active" title={sleep.setBy ? `Sleep timer set by ${sleep.setBy}` : 'Sleep timer'}>
                ⏾ {sleep.mode === 'position' ? 'stops at' : 'stops in'} {formatTime(sleepRemaining)}
              </span>
            )}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', letterSpacing: '.4px' }}>
            Synced for everyone
          </span>
        </div>

      </div>
    </div>
  );
}
