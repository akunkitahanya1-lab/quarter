import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,NETWORK_TICK_MS} from './config.js';
const supabaseModule = await import('https://esm.sh/@supabase/supabase-js@2.57.4');
export const supabase = supabaseModule.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{realtime:{params:{eventsPerSecond:30}}});
export function makeRoomCode(){return Math.random().toString(36).slice(2,8).toUpperCase();}
export function makePlayerId(){return crypto.randomUUID();}
export function connectRoom(code,onEvent,onStatus=()=>{}){
 const channel=supabase.channel(`ir-room-${code}`,{config:{broadcast:{self:false}}});
 channel.on('broadcast',{event:'player-join'},({payload})=>onEvent('join',payload));
 channel.on('broadcast',{event:'player-leave'},({payload})=>onEvent('leave',payload));
 channel.on('broadcast',{event:'player-input'},({payload})=>onEvent('input',payload));
 channel.on('broadcast',{event:'player-state'},({payload})=>onEvent('state',payload));
 channel.on('broadcast',{event:'lobby-state'},({payload})=>onEvent('lobby',payload));
 channel.on('broadcast',{event:'controller-nav'},({payload})=>onEvent('nav',payload));
 channel.on('broadcast',{event:'room-full'},({payload})=>onEvent('room-full',payload));
 channel.on('broadcast',{event:'race-start'},({payload})=>onEvent('start',payload));
 channel.on('broadcast',{event:'race-pause'},({payload})=>onEvent('pause',payload));
 channel.on('broadcast',{event:'race-finish'},({payload})=>onEvent('finish',payload));
 channel.subscribe(onStatus);
 return {channel,send:(event,payload)=>channel.send({type:'broadcast',event,payload}),close:()=>supabase.removeChannel(channel)};
}
export async function loadCatalog(){const [tracks,cars]=await Promise.all([supabase.from('ir_tracks').select('*').order('name'),supabase.from('ir_cars').select('*').order('name')]);if(tracks.error||cars.error)throw tracks.error||cars.error;return {tracks:tracks.data,cars:cars.data};}
export async function saveResult(row){const {error}=await supabase.from('ir_race_results').insert(row);if(error)console.warn('Result not saved:',error.message);}
export const networkTick=NETWORK_TICK_MS;
