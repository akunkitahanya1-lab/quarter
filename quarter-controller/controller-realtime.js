/* QUARTER CONTROLLER - Real-Time Multiplayer Transport Module
 * Supports:
 *   1. Per-game Multiplayer Registry with unique PIN prefixes (e.g. IR-XXXXXX for Island Racing)
 *   2. QR Code link auto-connect (?game=island-racing&room=IR-XXXXXX)
 *   3. Local BroadcastChannel (zero-setup multi-tab testing)
 *   4. Supabase Realtime Broadcast (production cross-device sync, publishable/anon key only)
 *   5. Custom WebSocket endpoint
 */

(function (global) {
  'use strict';

  // Registry game multiplayer. Setiap game punya awalan PIN unik sendiri.
  // Game multiplayer lain bisa ditambahkan ke objek ini saat sudah siap.
  const GAME_REGISTRY = {
    'island-racing': {
      id: 'island-racing',
      name: 'Island Racing',
      pinPrefix: 'IR',
      channelPrefix: 'ir-room-',
      supabaseUrl: 'https://pmzgxjobovhwuqzmusbb.supabase.co',
      supabaseKey: 'sb_publishable_kLDrx9_SG1wlvyu8PQWMag_ilOmTswk',
      status: 'active',
      guide: [
        ['Analog Kiri / D-PAD Kiri-Kanan', 'Setir (belok kiri dan kanan)'],
        ['Bulat (O / B)', 'Maju / Gas / Akselerasi'],
        ['Plus (Q / Cross / A) / L2', 'Rem / Mundur'],
        ['R2 (atau STAR / R1)', 'Boost Nitro (N2O)'],
        ['DIAMOND (X / Square) / L1', 'Drift / Rem tangan'],
        ['D-PAD Atas / Bawah', 'Naik / turun gigi (manual)'],
        ['L3', 'Kopling (manual)'],
        ['D-PAD + SELECT (Lobby)', 'Pilih mobil, arena, dan posisi start'],
        ['PAUSE / START', 'Jeda balapan']
      ]
    }
  };

  function resolveGameFromPinOrId(rawPin, gameIdHint) {
    const cleaned = String(rawPin || '').toUpperCase().trim();
    if (gameIdHint && GAME_REGISTRY[gameIdHint]) {
      const g = GAME_REGISTRY[gameIdHint];
      const prefixRe = new RegExp('^' + g.pinPrefix + '-');
      const roomOnly = cleaned.replace(prefixRe, '');
      return { game: g, roomOnly, fullPin: roomOnly ? g.pinPrefix + '-' + roomOnly : '' };
    }
    const entries = Object.values(GAME_REGISTRY);
    for (let i = 0; i < entries.length; i++) {
      const g = entries[i];
      if (cleaned.startsWith(g.pinPrefix + '-')) {
        const roomOnly = cleaned.slice(g.pinPrefix.length + 1);
        return { game: g, roomOnly, fullPin: g.pinPrefix + '-' + roomOnly };
      }
    }
    // Default ke game aktif pertama (saat ini Island Racing)
    const fallback = GAME_REGISTRY['island-racing'];
    const roomOnly = cleaned.replace(/^QTR-/, '');
    return { game: fallback, roomOnly, fullPin: roomOnly ? fallback.pinPrefix + '-' + roomOnly : '' };
  }

  function parseQrPayload(rawText) {
    const txt = String(rawText || '').trim();
    if (!txt) return null;
    try {
      const u = new URL(txt);
      const room = u.searchParams.get('room') || u.searchParams.get('pin') || '';
      const game = u.searchParams.get('game') || '';
      if (room) return resolveGameFromPinOrId(room, game);
    } catch (_) {
      // Bukan URL, coba langsung sebagai PIN (mis. IR-AB12CD atau AB12CD)
    }
    if (/^([A-Z]{2,4}-)?[A-Z0-9]{4,8}$/i.test(txt)) {
      return resolveGameFromPinOrId(txt, '');
    }
    return null;
  }

  function makeUid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 'qc-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36);
  }

  class QuarterRealtimeClient {
    constructor(onStatus, onGameEvent) {
      this.onStatus = onStatus || function () {};
      this.onGameEvent = onGameEvent || function () {};
      this.mode = 'local'; // 'local' | 'game' | 'supabase' | 'ws'
      this.activeGame = null;
      this.roomCode = this.extractUrlParam('room') || '';
      this.roomOnly = '';
      this.playerName = 'Player';
      this.playerId = this.extractUrlParam('player') || makeUid();
      this.playerSlot = 'P1';
      this.connected = false;
      this.lastSentTs = 0;
      this.minIntervalMs = 16; // ~60 Hz realtime untuk gerakan halus & sinkron
      this._lastInputSig = '';
      this._heartbeatTimer = null;
      this._lastSnapshot = null;
      this.packetsSent = 0;

      this.bc = null;
      this.ws = null;
      this.supabaseClient = null;
      this.supabaseChannel = null;
      this._shiftEdge = { up: false, down: false };
      this._pauseEdge = false;
      this._navEdge = { up: false, down: false, left: false, right: false, ok: false };
      this.inLobby = true;
      this.lobbyFocus = 'car';
      this.isCaptain = false;
    }

    extractUrlParam(key) {
      try {
        const params = new URLSearchParams(window.location.search);
        return params.get(key) || '';
      } catch (_) {
        return '';
      }
    }

    setStatus(state, label) {
      this.connected = state === 'connected';
      this.onStatus(state, label, this.playerSlot, this.roomCode || 'OFFLINE');
    }

    disconnect() {
      if (this.mode === 'game' && this.connected) {
        this._sendGameEvent('player-leave', { id: this.playerId });
      }
      if (this.bc) {
        try { this.bc.close(); } catch (_) {}
        this.bc = null;
      }
      if (this.ws) {
        try { this.ws.close(); } catch (_) {}
        this.ws = null;
      }
      if (this.supabaseChannel && typeof this.supabaseChannel.unsubscribe === 'function') {
        try { this.supabaseChannel.unsubscribe(); } catch (_) {}
        this.supabaseChannel = null;
      }
      this.activeGame = null;
      this.setStatus('disconnected', 'Offline');
    }

    connectLocal(roomCode, playerName) {
      this.disconnect();
      this.mode = 'local';
      this.roomCode = (roomCode || 'QTR-0402').toUpperCase().trim();
      this.roomOnly = this.roomCode;
      this.playerName = (playerName || 'Player').trim();
      this.playerSlot = 'P1';

      if (typeof BroadcastChannel !== 'undefined') {
        this.bc = new BroadcastChannel('quarter_station_' + this.roomCode);
        this.bc.postMessage({
          type: 'join',
          room: this.roomCode,
          playerId: this.playerId,
          playerName: this.playerName,
          ts: Date.now()
        });
        this.setStatus('connected', 'Local Room Ready');
      } else {
        this.setStatus('connected', 'Local Demo Mode');
      }
    }

    async connectGame(rawPin, playerName, gameIdHint) {
      const resolved = resolveGameFromPinOrId(rawPin, gameIdHint);
      if (!resolved || !resolved.roomOnly || resolved.roomOnly.length < 4) {
        this.setStatus('error', 'PIN game tidak valid');
        return { ok: false, error: 'Masukkan PIN room yang valid (contoh: IR-AB12CD).' };
      }

      this.disconnect();
      this.mode = 'game';
      this.activeGame = resolved.game;
      this.roomOnly = resolved.roomOnly;
      this.roomCode = resolved.fullPin;
      this.playerName = (playerName || 'RACER').trim().slice(0, 20);
      this.inLobby = true;
      this.lobbyFocus = 'car';
      this.setStatus('connecting', 'Menghubungkan ke ' + this.activeGame.name + '...');

      const topic = this.activeGame.channelPrefix + this.roomOnly;
      const handleIncoming = (event, payload) => {
        if (!payload) return;
        if (event === 'lobby-state') {
          const players = payload.players || [];
          const me = players.find(p => p.id === this.playerId);
          if (me) {
            this.playerSlot = 'P' + (me.slot || 1);
            this.isCaptain = !!me.isCaptain;
            this.setStatus('connected', this.activeGame.name + ' (' + this.roomCode + ')');
          }
          if (payload.phase === 'racing') this.inLobby = false;
          else if (payload.phase === 'lobby') this.inLobby = true;
        } else if (event === 'race-start') {
          this.inLobby = false;
        } else if (event === 'race-finish') {
          this.inLobby = true;
        } else if (event === 'room-full' && payload.id === this.playerId) {
          this.disconnect();
          this.setStatus('error', payload.message || 'Room penuh');
          return;
        }
        this.onGameEvent(event, payload, this.activeGame);
      };

      // 1. Selalu buka BroadcastChannel lokal agar tab lokal langsung sinkron tanpa internet
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          this.bc = new BroadcastChannel(topic);
          this.bc.onmessage = (ev) => {
            const msg = ev && ev.data;
            if (msg && msg.event) handleIncoming(msg.event, msg.payload);
          };
        } catch (_) {
          this.bc = null;
        }
      }

      const sendJoin = () => {
        this._sendGameEvent('player-join', {
          id: this.playerId,
          name: this.playerName
        });
      };

      // 2. Hubungkan Supabase Realtime Broadcast untuk lintas perangkat (HP -> PC)
      try {
        const mod = await import('https://esm.sh/@supabase/supabase-js@2.57.4');
        this.supabaseClient = mod.createClient(this.activeGame.supabaseUrl, this.activeGame.supabaseKey, {
          realtime: { params: { eventsPerSecond: 60 } }
        });
        const channel = this.supabaseClient.channel(topic, {
          config: { broadcast: { self: false, ack: false } }
        });
        ['lobby-state', 'player-state', 'race-start', 'race-pause', 'race-finish', 'room-full'].forEach(ev => {
          channel.on('broadcast', { event: ev }, (msg) => handleIncoming(ev, msg && msg.payload));
        });
        channel.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            this.setStatus('connected', 'Terhubung ke ' + this.activeGame.name);
            sendJoin();
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            // Tetap izinkan fallback BroadcastChannel lokal jika ada
            if (this.bc) {
              this.setStatus('connected', 'Mode Lokal ' + this.activeGame.name);
              sendJoin();
            } else {
              this.setStatus('error', 'Gagal terhubung ke server');
            }
          }
        });
        this.supabaseChannel = channel;
      } catch (_) {
        // Offline / tanpa CDN: tetap aktif lewat BroadcastChannel lokal
        this.setStatus('connected', 'Mode Lokal ' + this.activeGame.name);
        sendJoin();
      }

      return { ok: true, game: this.activeGame, pin: this.roomCode };
    }

    _sendGameEvent(event, payload) {
      if (this.bc) {
        try { this.bc.postMessage({ event, payload }); } catch (_) {}
      }
      if (this.supabaseChannel) {
        try {
          this.supabaseChannel.send({
            type: 'broadcast',
            event,
            payload
          });
        } catch (_) {}
      }
    }

    connectWebSocket(wsUrl, roomCode, playerName) {
      this.disconnect();
      if (!wsUrl || !/^wss?:\/\//i.test(wsUrl)) {
        this.setStatus('error', 'Invalid WebSocket URL');
        return;
      }
      this.mode = 'ws';
      this.roomCode = (roomCode || 'QTR-0402').toUpperCase().trim();
      this.playerName = (playerName || 'Player').trim();
      this.setStatus('connecting', 'Connecting WS...');

      try {
        const socket = new WebSocket(wsUrl);
        socket.onopen = () => {
          socket.send(JSON.stringify({ type: 'join', room: this.roomCode, playerName: this.playerName }));
          this.setStatus('connected', 'Connected (WS)');
        };
        socket.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.type === 'assigned' && msg.playerId) {
              this.playerSlot = msg.playerId;
              this.setStatus('connected', 'Connected (WS)');
            }
          } catch (_) {}
        };
        socket.onerror = () => this.setStatus('error', 'WS Connection Failed');
        socket.onclose = () => { if (this.mode === 'ws') this.setStatus('disconnected', 'WS Closed'); };
        this.ws = socket;
      } catch (_) {
        this.setStatus('error', 'WS Blocked');
      }
    }

    _mapIslandRacingInput(snapshot) {
      const b = snapshot.buttons || {};
      const dp = snapshot.dpad || { x: 0, y: 0, up: 0, down: 0, left: 0, right: 0 };
      const aL = (snapshot.analog && snapshot.analog.L) || { x: 0, y: 0 };
      const steerRaw = Math.abs(aL.x) > 0.06 ? aL.x : (dp.right ? 1 : (dp.left ? -1 : 0));

      const upNow = !!dp.up;
      const downNow = !!dp.down;
      let shift = 0;
      if (upNow && !this._shiftEdge.up) shift = 1;
      else if (downNow && !this._shiftEdge.down) shift = -1;
      this._shiftEdge.up = upNow;
      this._shiftEdge.down = downNow;

      return {
        steer: Math.max(-1, Math.min(1, steerRaw)),
        throttle: b.O > 0 ? 1 : 0,
        brake: (b.Q > 0 || b.L2 > 0) ? 1 : 0,
        clutch: b.L3 > 0 ? 1 : 0,
        drift: !!(b.DIAMOND > 0 || b.L1 > 0),
        nitro: !!(b.R2 > 0 || b.STAR > 0 || b.R1 > 0),
        shift
      };
    }

    _handleIslandLobbyNav(snapshot) {
      const b = snapshot.buttons || {};
      const dp = snapshot.dpad || { up: 0, down: 0, left: 0, right: 0 };
      const rows = this.isCaptain ? ['car', 'arena', 'pos'] : ['car', 'pos'];
      const selNow = !!(b.SELECT > 0 || b.START > 0);
      const edges = {
        up: !!dp.up && !this._navEdge.up,
        down: !!dp.down && !this._navEdge.down,
        left: !!dp.left && !this._navEdge.left,
        right: !!dp.right && !this._navEdge.right,
        ok: selNow && !this._navEdge.ok
      };
      this._navEdge = {
        up: !!dp.up,
        down: !!dp.down,
        left: !!dp.left,
        right: !!dp.right,
        ok: selNow
      };

      if (edges.up || edges.down) {
        const idx = Math.max(0, rows.indexOf(this.lobbyFocus));
        this.lobbyFocus = rows[(idx + (edges.down ? 1 : -1) + rows.length) % rows.length];
        this._sendGameEvent('controller-nav', { id: this.playerId, action: edges.down ? 'down' : 'up', focus: this.lobbyFocus });
      } else if (edges.left || edges.right) {
        this._sendGameEvent('controller-nav', { id: this.playerId, action: edges.right ? 'right' : 'left', focus: this.lobbyFocus });
      } else if (edges.ok) {
        if (b.SELECT > 0) {
          this._sendGameEvent('controller-nav', {
            id: this.playerId,
            action: 'select',
            focus: this.lobbyFocus
          });
        } else {
          this._sendGameEvent('controller-nav', {
            id: this.playerId,
            action: this.isCaptain ? 'ok' : 'ready',
            focus: this.isCaptain ? 'start' : this.lobbyFocus
          });
        }
      }
    }

    _startHeartbeat() {
      if (this._heartbeatTimer) return;
      this._heartbeatTimer = setInterval(() => {
        if (!this.connected) {
          clearInterval(this._heartbeatTimer);
          this._heartbeatTimer = null;
          return;
        }
        if (this.mode === 'game' && this.activeGame && this.activeGame.id === 'island-racing' && !this.inLobby && this._lastSnapshot) {
          const mapped = this._mapIslandRacingInput(this._lastSnapshot);
          this._sendGameEvent('player-input', {
            id: this.playerId,
            name: this.playerName,
            input: mapped
          });
        }
      }, 110);
    }

    sendInput(snapshot, forceSend) {
      if (!this.connected) return;
      this._lastSnapshot = snapshot;
      if (this.mode === 'game' && this.activeGame && this.activeGame.id === 'island-racing') {
        this._startHeartbeat();
        const b = snapshot.buttons || {};
        const dp = snapshot.dpad || {};
        const sig = `${b.O?1:0}${b.Q?1:0}${b.R2?1:0}${b.L2?1:0}${b.L1?1:0}${b.R1?1:0}${b.DIAMOND?1:0}${b.STAR?1:0}${b.L3?1:0}${b.SELECT?1:0}${b.START?1:0}${b.PAUSE?1:0}|${dp.up?1:0}${dp.down?1:0}${dp.left?1:0}${dp.right?1:0}`;
        const edgeChanged = sig !== this._lastInputSig;
        this._lastInputSig = sig;

        const now = performance.now();
        if (!forceSend && !edgeChanged && (now - this.lastSentTs < this.minIntervalMs)) return;
        this.lastSentTs = now;

        const pauseNow = !!(b.PAUSE > 0);
        if (pauseNow && !this._pauseEdge) {
          this._sendGameEvent('race-pause', { paused: true, by: this.playerId });
        }
        this._pauseEdge = pauseNow;

        if (this.inLobby) {
          this._handleIslandLobbyNav(snapshot);
        }
        const mapped = this._mapIslandRacingInput(snapshot);
        this.packetsSent++;
        this._sendGameEvent('player-input', {
          id: this.playerId,
          name: this.playerName,
          input: mapped
        });
        return;
      }

      const now = performance.now();
      if (!forceSend && (now - this.lastSentTs < this.minIntervalMs)) return;
      this.lastSentTs = now;

      const packet = {
        type: 'input',
        room: this.roomCode,
        playerId: this.playerSlot,
        seq: snapshot.seq,
        ts: snapshot.ts,
        profile: snapshot.profile,
        analog: snapshot.analog,
        buttons: snapshot.buttons
      };

      this.packetsSent++;
      if (this.mode === 'local' && this.bc) {
        try { this.bc.postMessage(packet); } catch (_) {}
      } else if (this.mode === 'ws' && this.ws && this.ws.readyState === 1) {
        try { this.ws.send(JSON.stringify(packet)); } catch (_) {}
      }
    }
  }

  global.QuarterRealtime = {
    QuarterRealtimeClient,
    GAME_REGISTRY,
    resolveGameFromPinOrId,
    parseQrPayload
  };
})(window);
