const { v4: uuidv4 } = require('uuid');

const MAX_QUEUE_SIZE = 20;

class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> { id, participants, queue, playerState, createdAt }
  }

  createRoom() {
    const roomId = this.generateRoomId();
    const room = {
      id: roomId,
      ownerId: null, // stable userId of the creator (reclaims admin on return)
      participants: [],
      queue: [],
      playerState: {
        currentSong: null,
        currentIndex: -1,
        isPlaying: false,
        position: 0,
        // Sleep timer / "stop at" — { stopAt: epochMs, mode: 'duration'|'position', setBy } or null
        sleep: null,
        lastUpdated: Date.now()
      },
      createdAt: Date.now()
    };
    this.rooms.set(roomId, room);
    return room;
  }

  getRoom(roomId) {
    return this.rooms.get(roomId) || null;
  }

  deleteRoom(roomId) {
    this.rooms.delete(roomId);
  }

  /**
   * Add (or re-attach) a participant.
   *
   * Identity: clients send a stable `userId` (persisted locally) that survives
   * leaving/rejoining. If a participant with the same `userId` is already in the
   * room we treat this as a RE-ATTACH: we move them to the new socket and keep
   * their role (so a returning admin is still admin), instead of creating a
   * duplicate "V (1)".
   *
   * @returns {{ participant: object, reconnected: boolean }}
   */
  addParticipant(roomId, socketId, { name, role = 'listener', userId = null }) {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    const displayName = String(name || 'Guest').slice(0, 30);

    // Never let one socket occupy the room twice (e.g. rejoin before the old
    // connection's leave was processed).
    const dupIndex = room.participants.findIndex(p => p.id === socketId);
    if (dupIndex !== -1) room.participants.splice(dupIndex, 1);

    // Returning user: restore identity + role, adopt the new socket.
    if (userId) {
      const existing = room.participants.find(p => p.userId === userId);
      if (existing) {
        existing.id = socketId;
        if (displayName.trim()) existing.name = displayName;
        existing.reconnectedAt = Date.now();
        return { participant: existing, reconnected: true };
      }
    }

    // Validate role
    const validRoles = ['admin', 'moderator', 'listener'];
    if (!validRoles.includes(role)) role = 'listener';

    // If room is empty, first person is admin
    if (room.participants.length === 0) role = 'admin';

    const participant = {
      id: socketId,
      userId: userId || null,
      name: displayName,
      role,
      joinedAt: Date.now()
    };

    // Deduplicate names only against OTHER identities, so a returning user can
    // never collide with their own lingering session.
    const takenNames = room.participants
      .filter(p => !userId || p.userId !== userId)
      .map(p => p.name);
    if (takenNames.includes(participant.name)) {
      let counter = 1;
      while (takenNames.includes(`${participant.name} (${counter})`)) counter++;
      participant.name = `${participant.name} (${counter})`;
    }

    room.participants.push(participant);
    return { participant, reconnected: false };
  }

  setOwner(roomId, userId) {
    const room = this.rooms.get(roomId);
    if (room) room.ownerId = userId || null;
  }

  getParticipant(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    return room.participants.find(p => p.id === socketId) || null;
  }

  removeParticipant(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const index = room.participants.findIndex(p => p.id === socketId);
    if (index === -1) return false;

    room.participants.splice(index, 1);
    return true;
  }

  getParticipantBySocketId(socketId) {
    for (const room of this.rooms.values()) {
      const participant = room.participants.find(p => p.id === socketId);
      if (participant) return participant;
    }
    return null;
  }

  updateParticipantRole(roomId, socketId, newRole) {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const participant = room.participants.find(p => p.id === socketId);
    if (!participant) return false;

    participant.role = newRole;
    return true;
  }

  getParticipants(roomId) {
    const room = this.rooms.get(roomId);
    return room ? room.participants : [];
  }

  addToQueue(roomId, song) {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error('Room not found');

    const queueItem = {
          id: uuidv4(),
          title: song.title || song.fileName || 'Unknown Track',
          fileName: song.fileName || '',
          url: song.url || '',
          filePath: song.filePath || null,
          fileType: song.fileType || 'audio/mpeg',
          duration: song.duration || 0,
          addedBy: song.addedBy || 'Unknown',
          addedById: song.addedById || '',
          addedAt: Date.now(),
          source: song.source || 'local', // 'local' | 'gdrive' | 'youtube'
          videoId: song.videoId || null, // YouTube: lets clients play via the IFrame Player API
          lastPlayedAt: null // tracks recency for LRU eviction
        };

    room.queue.push(queueItem);
    return queueItem;
  }

  removeFromQueue(roomId, songId) {
      const room = this.rooms.get(roomId);
      if (!room) return false;

      const index = room.queue.findIndex(s => s.id === songId);
      if (index === -1) return false;

      room.queue.splice(index, 1);

      // Adjust current index if needed
      if (room.playerState.currentIndex >= index) {
        room.playerState.currentIndex = Math.max(-1, room.playerState.currentIndex - 1);
      }

      return true;
    }

    markSongPlayed(roomId, songId) {
      const room = this.rooms.get(roomId);
      if (!room) return;

      const song = room.queue.find(s => s.id === songId);
      if (song) {
        song.lastPlayedAt = Date.now();
      }
    }

    evictLRU(roomId) {
      const room = this.rooms.get(roomId);
      if (!room) return null;

      // Count only disk-based songs (local uploads + Google Drive downloads)
      const diskSongs = room.queue.filter(s => s.source === 'local' || s.source === 'gdrive');
      // YouTube songs are streamed (no disk usage), so they're excluded from the LRU limit

      // Only evict if disk-based songs exceed max size
      if (diskSongs.length <= MAX_QUEUE_SIZE) return null;

      // Find the LRU disk-based song - exclude the currently playing song
      const currentSongId = room.playerState.currentSong?.id;
      const eligible = diskSongs.filter(s => s.id !== currentSongId);

      if (eligible.length === 0) return null;

      // Sort by lastPlayedAt (nulls first = never played), then by addedAt (oldest first)
      eligible.sort((a, b) => {
        // Never-played items come first (most eligible for eviction)
        if (a.lastPlayedAt === null && b.lastPlayedAt !== null) return -1;
        if (a.lastPlayedAt !== null && b.lastPlayedAt === null) return 1;
        // Both played or both never played - compare timestamps
        const aTime = a.lastPlayedAt || a.addedAt;
        const bTime = b.lastPlayedAt || b.addedAt;
        return aTime - bTime;
      });

      const lru = eligible[0];
      this.removeFromQueue(roomId, lru.id);
      return lru;
    }

    /** Get count of disk-based songs (local + gdrive) in the queue */
    getDiskSongCount(roomId) {
      const room = this.rooms.get(roomId);
      if (!room) return 0;
      return room.queue.filter(s => s.source === 'local' || s.source === 'gdrive').length;
    }

    /** Get count of YouTube stream songs in the queue */
    getYoutubeSongCount(roomId) {
      const room = this.rooms.get(roomId);
      if (!room) return 0;
      return room.queue.filter(s => s.source === 'youtube').length;
    }

    /**
     * Register a participant's local copy for "Local Play" (no upload).
     *
     * Items are keyed by `mediaKey` (a client-computed fingerprint of the file),
     * so two people who pick the SAME file land on ONE queue item instead of
     * duplicates. The item stays HELD until at least two distinct participants
     * have provided a matching file; only then is it playable (and the server
     * syncs play/pause/seek across the peers, each playing their own local copy).
     */
    provideLocalFile(roomId, participant, { mediaKey, fileName, size, duration, title }) {
      const room = this.rooms.get(roomId);
      if (!room) throw new Error('Room not found');
      if (!mediaKey) throw new Error('Missing media key');

      let item = room.queue.find(s => s.source === 'local-device' && s.mediaKey === mediaKey);
      if (!item) {
        item = {
          id: uuidv4(),
          title: String(title || fileName || 'Local track').slice(0, 100),
          fileName: fileName || '',
          url: '',
          filePath: null,
          fileType: '',
          duration: duration || 0,
          size: size || 0,
          addedBy: participant.name,
          addedById: participant.id,
          addedAt: Date.now(),
          source: 'local-device', // played from each peer's own local copy
          mediaKey,
          providers: {},          // providerId (userId|socketId) -> display name
          providerCount: 0,
          held: true,
          lastPlayedAt: null
        };
        room.queue.push(item);
      }

      const providerId = participant.userId || participant.id;
      item.providers[providerId] = participant.name;
      item.providerCount = Object.keys(item.providers).length;
      item.held = item.providerCount < 2;
      return item;
    }

    /**
     * Remove a participant's local-file registrations (on leave). Items that
     * drop below two providers go back on hold; items with zero providers are
     * removed (unless they're the song currently playing).
     */
    removeLocalProvider(roomId, providerId) {
      const room = this.rooms.get(roomId);
      if (!room || !providerId) return false;
      let changed = false;
      const currentId = room.playerState.currentSong?.id;

      for (let i = room.queue.length - 1; i >= 0; i--) {
        const item = room.queue[i];
        if (item.source !== 'local-device' || !item.providers || !item.providers[providerId]) continue;
        delete item.providers[providerId];
        item.providerCount = Object.keys(item.providers).length;
        item.held = item.providerCount < 2;
        changed = true;

        if (item.providerCount === 0 && item.id !== currentId) {
          room.queue.splice(i, 1);
          if (room.playerState.currentIndex > i) room.playerState.currentIndex--;
        }
      }
      return changed;
    }

  reorderQueue(roomId, fromIndex, toIndex) {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    if (fromIndex < 0 || fromIndex >= room.queue.length) return false;
    if (toIndex < 0 || toIndex >= room.queue.length) return false;
    if (fromIndex === toIndex) return true;

    const [moved] = room.queue.splice(fromIndex, 1);
    room.queue.splice(toIndex, 0, moved);

    // Adjust current index
    if (room.playerState.currentIndex === fromIndex) {
      room.playerState.currentIndex = toIndex;
    } else if (fromIndex < room.playerState.currentIndex && toIndex >= room.playerState.currentIndex) {
      room.playerState.currentIndex--;
    } else if (fromIndex > room.playerState.currentIndex && toIndex <= room.playerState.currentIndex) {
      room.playerState.currentIndex++;
    }

    return true;
  }

  getQueue(roomId) {
    const room = this.rooms.get(roomId);
    return room ? room.queue : [];
  }

  setPlayerState(roomId, updates) {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.playerState = { ...room.playerState, ...updates };
  }

  getPlayerState(roomId) {
    const room = this.rooms.get(roomId);
    return room ? { ...room.playerState } : null;
  }

  generateRoomId() {
    // Generate a short, readable room ID (6 chars)
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude similar-looking chars
    let id;
    do {
      id = '';
      for (let i = 0; i < 6; i++) {
        id += chars[Math.floor(Math.random() * chars.length)];
      }
    } while (this.rooms.has(id));
    return id;
  }
}

module.exports = RoomManager;