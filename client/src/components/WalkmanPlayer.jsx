import React from 'react';

const sourceLabel = (song) => {
  if (!song) return null;
  switch (song.source) {
    case 'youtube': return '🎬 YouTube';
    case 'gdrive': return '☁ Drive';
    case 'local-device': return song.held ? '📱 Local · waiting' : '📱 Local · ready';
    default: return '📁 Upload';
  }
};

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
  videoSlot,     // always-mounted node (e.g. YtIframePlayer) — audio keeps playing when collapsed
  showVideo,     // false -> collapsed to 1px; true -> expands with a video screen
  onToggleVideo, // shown when a YouTube video screen is available
  compact        // true -> hide the art tile (used on mobile when video is shown)
}) {
  const initial = (currentSong?.title || '♪').trim().charAt(0).toUpperCase() || '♪';

  return (
    <div className="aero" style={{ padding: '20px', position: 'relative', overflow: 'hidden' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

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
              aspectRatio: '16 / 9',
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {!compact && (
            <div className={`art-tile ${isPlaying ? 'pulse' : ''}`} style={{ width: '64px', height: '64px', flexShrink: 0, fontSize: '24px' }}>
              <span style={{ position: 'relative', zIndex: 1 }}>{currentSong ? initial : '♪'}</span>
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '11px',
              letterSpacing: '1.4px',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              marginBottom: '4px',
            }}>
              {isPlaying ? 'Now Playing' : currentSong ? 'Paused' : 'Nothing playing'}
            </div>
            <div style={{
              fontSize: '17px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }} title={currentSong?.title}>
              {currentSong ? currentSong.title : 'Add songs to the queue'}
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '4px',
              fontSize: '12px',
              color: 'var(--text-secondary)',
            }}>
              {currentSong?.addedBy && <span>added by {currentSong.addedBy}</span>}
              {currentSong && <span className="chip" style={{ padding: '2px 8px', fontSize: '10px' }}>{sourceLabel(currentSong)}</span>}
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
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '8px',
            fontSize: '12px',
            color: 'var(--text-secondary)',
            fontVariantNumeric: 'tabular-nums',
          }}>
            <span>{formatTime(localPosition)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Transport */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px' }}>
          <button className="icon-btn" onClick={onPrev} disabled={!canControl || !currentSong}
            style={{ width: '48px', height: '48px', fontSize: '18px' }} title="Previous">⏮</button>
          <button className={`icon-btn ${!isPlaying ? 'primary' : ''}`} onClick={isPlaying ? onPause : onPlay}
            disabled={!canControl} style={{ width: '68px', height: '68px', fontSize: '26px' }}
            title={isPlaying ? 'Pause' : 'Play'}>
            {isPlaying ? '⏸' : '▶'}
          </button>
          <button className="icon-btn" onClick={onNext} disabled={!canControl || !currentSong}
            style={{ width: '48px', height: '48px', fontSize: '18px' }} title="Next">⏭</button>
        </div>

        {/* Status + actions */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          borderTop: '1px solid var(--border)',
          paddingTop: '14px',
          flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%',
              background: isPlaying ? 'var(--success)' : 'var(--text-muted)',
              boxShadow: isPlaying ? '0 0 0 4px rgba(127,200,169,0.18)' : 'none',
            }} />
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {isPlaying ? 'Playing' : currentSong ? 'Paused' : 'Ready'}
            </span>
            {myInfo && <span className={`role-badge ${myInfo.role}`} style={{ marginLeft: '4px' }}>{myInfo.role}</span>}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onToggleVideo && (
              <button className="btn" onClick={onToggleVideo} style={{ padding: '7px 14px', fontSize: '13px' }}
                title={showVideo ? 'Hide the video screen' : 'Show the video screen (audio keeps playing)'}>
                {showVideo ? '🎬 Hide video' : '🎬 Show video'}
              </button>
            )}
            <button className="btn primary" onClick={onAddSource} style={{ padding: '7px 16px', fontSize: '13px' }}>
              ＋ Add song
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
