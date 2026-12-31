# QUARTER CONTROLLER — Universal Mobile Gamepad

Modular web-based mobile gamepad for QUARTER Game Station. Designed to run full-screen in mobile landscape browsers with zero installation, custom SVG iconography, customizable layouts, background appearance controls, physical Web Gamepad API support, and real-time multiplayer transport.

## File Structure

- `controller.html` — Entry point containing SVG glyphs, control stage, edit toolbar, element inspector, and settings drawer.
- `controller.css` — Monochrome precision design system using CSS Grid, Flexbox, responsive clamp sizing, and zero neon/emoji styling.
- `controller-input.js` — Universal Input Engine normalizing virtual touch and physical gamepad inputs with deadzone, sensitivity, and 8-direction quantization.
- `controller-layout.js` — Preset manager (`CLASSIC`, `TOP ANALOG`, `SPLIT`, `CUSTOM`), pointer drag-and-drop editing, boundary clamping, and collision prevention.
- `controller-background.js` — Background preset gallery, local image upload, blur/brightness/opacity/scale/position controls, and optional Supabase Storage sync.
- `controller-settings.js` — Settings persistence (`localStorage` + optional Supabase config table sync) and landscape orientation lock.
- `controller-gamepad.js` — Web Gamepad API integration for PlayStation DualShock/DualSense, Xbox, Bluetooth, and USB gamepads with interactive remapping and live axis/button testing.
- `controller-realtime.js` — Real-time transport supporting `BroadcastChannel` (local multi-tab testing), Supabase Realtime Broadcast, and WebSocket servers.
- `controller.js` — Main orchestrator binding pointer capture, analog spring animations (GSAP), UI drawers, and event wiring.
- `supabase_schema.sql` — Database tables, storage bucket, and Row Level Security (RLS) policies for `quarter-controller-backgrounds` and `quarter_controller_configs`.

## Security Notes

- Always use only the Supabase `anon` public key on the frontend. Never place `service_role` keys in client-side code.
- Apply `supabase_schema.sql` in your Supabase SQL Editor before enabling authenticated cloud sync.
