import React, { useState } from 'react';
import CatLogo from '../components/CatLogo';
import Wallpaper from '../components/Wallpaper';
import ThemePicker from '../components/ThemePicker';

export default function Landing({ socket, onRoomCreated, onRoomJoined }) {
  const [tab, setTab] = useState('create'); // 'create' | 'join'
  const [name, setName] = useState(() => {
    try { return localStorage.getItem('wojo:userName') || ''; } catch { return ''; }
  });
  const [role, setRole] = useState('moderator');
  const [roomIdInput, setRoomIdInput] = useState('');
  const [joinRole, setJoinRole] = useState('listener');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }
    setLoading(true);
    setError('');
    const result = await socket.createRoom(name.trim(), role);
    setLoading(false);
    if (result.success) {
      try { localStorage.setItem('wojo:userName', name.trim()); } catch { /* ignore */ }
      onRoomCreated(result.roomId);
    } else {
      setError(result.error || 'Failed to create room');
    }
  };

  const handleJoin = async () => {
    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }
    if (!roomIdInput.trim()) {
      setError('Please enter a room ID');
      return;
    }
    setLoading(true);
    setError('');
    const result = await socket.joinRoom(roomIdInput.trim(), name.trim(), joinRole);
    setLoading(false);
    if (result.success) {
      try { localStorage.setItem('wojo:userName', name.trim()); } catch { /* ignore */ }
      onRoomJoined(result.roomId);
    } else {
      setError(result.error || 'Failed to join room');
    }
  };

  const roleOptions = [
    { value: 'moderator', label: 'Moderator', desc: 'Control playback & queue' },
    { value: 'listener', label: 'Listener', desc: 'Listen & chat' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 20px', position: 'relative' }}>
      <Wallpaper artwork={null} />

      <div className="card player-in" style={{ maxWidth: '500px', width: '100%', padding: '34px 30px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '26px' }}>
          <CatLogo size={78} style={{ display: 'block', margin: '0 auto 14px', borderRadius: '20px', boxShadow: 'var(--shadow-sm)' }} />
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 800, letterSpacing: '-0.4px', marginBottom: '6px' }}>
            Wojo Music
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Listen together, perfectly in sync.</p>
        </div>

        {/* Connection status */}
        {!socket.isConnected && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            padding: '10px', marginBottom: '18px',
            background: 'rgba(229,115,115,0.12)', border: '1px solid var(--danger)',
            borderRadius: 'var(--radius)', color: 'var(--danger)', fontSize: '13px',
          }}>
            <span className="pulse">●</span> Connecting to server…
          </div>
        )}

        {/* Tabs */}
        <div className="segmented" style={{ marginBottom: '22px' }}>
          <button className={tab === 'create' ? 'active' : ''} onClick={() => { setTab('create'); setError(''); }}>Create room</button>
          <button className={tab === 'join' ? 'active' : ''} onClick={() => { setTab('join'); setError(''); }}>Join room</button>
        </div>

        {/* Name */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 500 }}>
            Your name
          </label>
          <input
            className="input"
            placeholder="Enter your name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { tab === 'create' ? handleCreate() : handleJoin(); } }}
            maxLength={30}
          />
        </div>

        {tab === 'create' ? (
          <>
            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 500 }}>
                Your role
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {roleOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setRole(opt.value)}
                    className="btn"
                    style={{
                      flex: 1, padding: '12px 10px', borderRadius: 'var(--radius)',
                      background: role === opt.value ? 'rgba(var(--accent-rgb),0.16)' : 'var(--surface-2)',
                      borderColor: role === opt.value ? 'var(--accent)' : 'var(--border)',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{opt.label}</div>
                    <div style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '3px' }}>{opt.desc}</div>
                  </button>
                ))}
              </div>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                You'll be the admin since you're creating the room.
              </p>
            </div>

            <button className="btn primary" style={{ width: '100%', padding: '14px', fontSize: '15px' }}
              onClick={handleCreate} disabled={loading || !socket.isConnected}>
              {loading ? 'Creating room…' : 'Create music room'}
            </button>
          </>
        ) : (
          <>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '6px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 500 }}>
                Room ID
              </label>
              <input
                className="input"
                placeholder="ABC123"
                value={roomIdInput}
                onChange={(e) => setRoomIdInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => { if (e.key === 'Enter') handleJoin(); }}
                maxLength={6}
                style={{ textTransform: 'uppercase', letterSpacing: '8px', textAlign: 'center', fontSize: '22px', fontWeight: 600 }}
              />
            </div>

            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 500 }}>
                Join as
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {roleOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setJoinRole(opt.value)}
                    className="btn"
                    style={{
                      flex: 1, padding: '12px 10px', borderRadius: 'var(--radius)',
                      background: joinRole === opt.value ? 'rgba(var(--accent-rgb),0.16)' : 'var(--surface-2)',
                      borderColor: joinRole === opt.value ? 'var(--accent)' : 'var(--border)',
                      fontSize: '13px', fontWeight: 600,
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                Moderators control playback; listeners just listen and chat.
              </p>
            </div>

            <button className="btn primary" style={{ width: '100%', padding: '14px', fontSize: '15px' }}
              onClick={handleJoin} disabled={loading || !socket.isConnected}>
              {loading ? 'Joining room…' : 'Join room'}
            </button>
          </>
        )}

        {error && (
          <div style={{
            marginTop: '16px', padding: '11px', textAlign: 'center', fontSize: '13px',
            background: 'rgba(229,115,115,0.12)', border: '1px solid var(--danger)',
            borderRadius: 'var(--radius)', color: 'var(--danger)',
          }}>
            {error}
          </div>
        )}

        {/* Theme picker — choose your look right on the homepage */}
        <div style={{ marginTop: '26px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-display)' }}>Choose your look</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Applies instantly</span>
          </div>
          <ThemePicker />
        </div>

        <div style={{ marginTop: '22px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
          Uploaded files · YouTube · Google Drive · Local play — synced for everyone.
        </div>
      </div>
    </div>
  );
}
