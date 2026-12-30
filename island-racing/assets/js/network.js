import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, NETWORK_TICK_MS } from './config.js';

export const GAME_PIN_PREFIX = 'IR';

let supabase = null;
try {
  const supabaseModule = await import('https://esm.sh/@supabase/supabase-js@2.57.4');
  supabase = supabaseModule.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    realtime: { params: { eventsPerSecond: 30 } }
  });
} catch (err) {
  console.warn('Supabase unavailable, using local BroadcastChannel mode:', err);
}

export { supabase };

export function makeRoomCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export function formatGamePin(code) {
  const clean = String(code || '').toUpperCase().replace(/^IR-/, '').trim();
  return clean ? `${GAME_PIN_PREFIX}-${clean}` : '';
}

export function makePlayerId() {
  return crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
    (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16)
  );
}

export function connectRoom(code, onEvent, onStatus = () => {}) {
  const cleanCode = String(code || '').toUpperCase().replace(/^IR-/, '').trim();
  const topic = `ir-room-${cleanCode}`;
  const eventMap = {
    'player-join': 'join',
    'player-leave': 'leave',
    'player-input': 'input',
    'player-state': 'state',
    'lobby-state': 'lobby',
    'controller-nav': 'nav',
    'room-full': 'room-full',
    'race-start': 'start',
    'race-pause': 'pause',
    'race-finish': 'finish'
  };

  // Zero-latency local BroadcastChannel bridge for Quarter Controller on same device/tabs
  let bc = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(topic);
      bc.onmessage = ev => {
        const msg = ev?.data;
        if (!msg || !msg.event) return;
        const mapped = eventMap[msg.event];
        if (mapped) onEvent(mapped, msg.payload);
      };
    } catch (_) {
      bc = null;
    }
  }

  let channel = null;
  if (supabase) {
    channel = supabase.channel(topic, { config: { broadcast: { self: false } } });
    for (const [ev, mapped] of Object.entries(eventMap)) {
      channel.on('broadcast', { event: ev }, ({ payload }) => onEvent(mapped, payload));
    }
    channel.subscribe(onStatus);
  } else {
    queueMicrotask(() => onStatus('SUBSCRIBED'));
  }

  return {
    channel,
    send(event, payload) {
      if (bc) {
        try { bc.postMessage({ event, payload }); } catch (_) {}
      }
      if (channel) {
        try { channel.send({ type: 'broadcast', event, payload }); } catch (_) {}
      }
    },
    close() {
      if (bc) {
        try { bc.close(); } catch (_) {}
        bc = null;
      }
      if (channel && supabase) {
        try { supabase.removeChannel(channel); } catch (_) {}
        channel = null;
      }
    }
  };
}

export async function loadCatalog() {
  if (!supabase) throw new Error('Supabase offline');
  const [tracks, cars] = await Promise.all([
    supabase.from('ir_tracks').select('*').order('name'),
    supabase.from('ir_cars').select('*').order('name')
  ]);
  if (tracks.error || cars.error) throw tracks.error || cars.error;
  return { tracks: tracks.data, cars: cars.data };
}

export async function saveResult(row) {
  if (!supabase) return;
  const { error } = await supabase.from('ir_race_results').insert(row);
  if (error) console.warn('Result not saved:', error.message);
}

export const networkTick = NETWORK_TICK_MS;
