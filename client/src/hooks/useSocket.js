import { useEffect, useRef, useCallback, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '';

// Stable per-browser identity so leaving and rejoining a room keeps the same
// user (name + role) instead of being treated as a brand-new person ("V (1)").
const USER_ID_KEY = 'wojo:userId';
function getOrCreateUserId() {
  try {
    let id = localStorage.getItem(USER_ID_KEY);
    if (!id) {
      id = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'u-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem(USER_ID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

// Resolve a socket acknowledgement, but never wait forever: a dropped socket or
// a stalled server handler would otherwise leave the caller (e.g. the
// "Fetching info..." button) spinning indefinitely. On timeout we resolve with
// a failure result the callers already know how to display.
const ACK_TIMEOUT_MS = 20000;
function emitWithAck(socket, event, payload, timeoutMs = ACK_TIMEOUT_MS) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ success: false, error: 'The server did not respond in time. Please try again.' });
    }, timeoutMs);
    socket.emit(event, payload, (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(res);
    });
  });
}

export function useSocket(roomId = null) {
  const socketRef = useRef(null);
  const userIdRef = useRef(getOrCreateUserId());
  const [isConnected, setIsConnected] = useState(false);
  const [playerState, setPlayerState] = useState(null);
  const [queue, setQueue] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [myInfo, setMyInfo] = useState(null);
  const [roomIdState, setRoomIdState] = useState(roomId);
  const _listenersRef = useRef(new Map());

  // Initialize socket connection
  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setIsConnected(false);
    });

    // Room joined event
    socket.on('room:joined', (data) => {
      setRoomIdState(data.roomId);
      setMyInfo(data.participant);
      setParticipants(data.participants);
      setQueue(data.queue);
      setPlayerState(data.playerState);
      setChatMessages([]);
    });

    socket.on('participants:update', (data) => {
      setParticipants(data);
    });

    socket.on('queue:updated', (data) => {
      setQueue(data);
    });

    socket.on('player:state', (data) => {
      setPlayerState(data);
    });

    socket.on('player:ended', () => {
      setPlayerState(prev => ({ ...prev, currentSong: null, isPlaying: false }));
    });

    socket.on('chat:message', (data) => {
      setChatMessages(prev => [...prev, data]);
    });

    socket.on('chat:system', (message) => {
      const systemMsg = {
        id: Date.now().toString(36),
        sender: '🎵 System',
        message,
        timestamp: Date.now(),
        isSystem: true
      };
      setChatMessages(prev => [...prev, systemMsg]);
    });

    socket.on('role:promoted', ({ role }) => {
      setMyInfo(prev => ({ ...prev, role }));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Room actions
  const createRoom = useCallback((name, role) => {
    return new Promise((resolve) => {
      socketRef.current.emit('room:create', { name, role, userId: userIdRef.current }, resolve);
    });
  }, []);

  const joinRoom = useCallback((roomId, name, role) => {
    return new Promise((resolve) => {
      socketRef.current.emit('room:join', { roomId: roomId.toUpperCase(), name, role, userId: userIdRef.current }, resolve);
    });
  }, []);

  const leaveRoom = useCallback(() => {
    if (roomIdState) {
      socketRef.current.emit('room:leave', { roomId: roomIdState });
      setRoomIdState(null);
      setMyInfo(null);
      setParticipants([]);
      setQueue([]);
      setPlayerState(null);
      setChatMessages([]);
    }
  }, [roomIdState]);

  // Queue actions
  const addToQueue = useCallback((song) => {
    return emitWithAck(socketRef.current, 'queue:add', { roomId: roomIdState, song });
  }, [roomIdState]);

  const removeFromQueue = useCallback((songId) => {
      return new Promise((resolve) => {
        socketRef.current.emit('queue:remove', { roomId: roomIdState, songId }, resolve);
      });
    }, [roomIdState]);

    const reorderQueue = useCallback((fromIndex, toIndex) => {
      return new Promise((resolve) => {
        socketRef.current.emit('queue:reorder', { roomId: roomIdState, fromIndex, toIndex }, resolve);
      });
    }, [roomIdState]);

  // Player controls
  const play = useCallback(() => {
    socketRef.current.emit('player:play', { roomId: roomIdState });
  }, [roomIdState]);

  const pause = useCallback(() => {
    socketRef.current.emit('player:pause', { roomId: roomIdState });
  }, [roomIdState]);

  const seek = useCallback((position) => {
    socketRef.current.emit('player:seek', { roomId: roomIdState, position });
  }, [roomIdState]);

  const nextTrack = useCallback(() => {
    socketRef.current.emit('player:next', { roomId: roomIdState });
  }, [roomIdState]);

  const prevTrack = useCallback(() => {
      socketRef.current.emit('player:previous', { roomId: roomIdState });
    }, [roomIdState]);

    const playFromQueue = useCallback((index) => {
      return new Promise((resolve) => {
        socketRef.current.emit('player:playSpecific', { roomId: roomIdState, index }, resolve);
      });
    }, [roomIdState]);

  const reportProgress = useCallback((position) => {
    socketRef.current.emit('player:progress', { roomId: roomIdState, position });
  }, [roomIdState]);

  const syncPosition = useCallback((position, clientTimestamp) => {
    socketRef.current.emit('player:sync', { 
      roomId: roomIdState, 
      clientPosition: position,
      clientTimestamp 
    });
  }, [roomIdState]);

  // Chat
  const sendMessage = useCallback((message) => {
    if (message.trim()) {
      socketRef.current.emit('chat:message', { roomId: roomIdState, message: message.trim() });
    }
  }, [roomIdState]);

  // File upload — streamed over HTTP (multipart) instead of one big Socket.IO
  // binary message. Keeps large uploads off the server heap, avoids the socket
  // heartbeat dropping the connection mid-upload, and gives byte-level progress.
  const uploadFile = useCallback((file, onProgress) => {
    return new Promise((resolve) => {
      if (!roomIdState) return resolve({ success: false, error: 'Not in a room' });
      const form = new FormData();
      form.append('file', file, file.name);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${SOCKET_URL}/api/upload?roomId=${encodeURIComponent(roomIdState)}`);
      xhr.upload.onprogress = (e) => {
        if (onProgress && e.lengthComputable) onProgress(e.loaded / e.total);
      };
      xhr.onload = () => {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          resolve({ success: false, error: 'Upload failed' });
        }
      };
      xhr.onerror = () => resolve({ success: false, error: 'Network error during upload' });
      xhr.onabort = () => resolve({ success: false, error: 'Upload cancelled' });
      xhr.send(form);
    });
  }, [roomIdState]);

    // YouTube
    const addYoutube = useCallback((url) => {
      return emitWithAck(socketRef.current, 'youtube:add', { roomId: roomIdState, url });
    }, [roomIdState]);

    // Local Play — register this device's local copy of a file (no upload).
    const provideLocalFile = useCallback((payload) => {
      return emitWithAck(socketRef.current, 'local:provide', { roomId: roomIdState, ...payload });
    }, [roomIdState]);

    return {
    isConnected,
    socket: socketRef.current,
    roomId: roomIdState,
    myInfo,
    playerState,
    queue,
    participants,
    chatMessages,
    createRoom,
    joinRoom,
    leaveRoom,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    play,
    pause,
    seek,
    nextTrack,
    prevTrack,
        playFromQueue,
        reportProgress,
        syncPosition,
        sendMessage,
                uploadFile,
                addYoutube,
                provideLocalFile
              };
}