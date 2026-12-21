# Island Racing v0.2.0

This repository is linked to the Vercel project `island-racing`, but the application source has not yet been uploaded.

## Upload the application source
Upload the extracted contents of the prepared `Island-Racing-v0.2.0-Vercel-Ready.zip` to the repository root. Keep `package.json`, `vite.config.js`, and `vercel.json` at the root. Once the source is committed to `main`, the connected Vercel project can build it.

## App structure
- `/` — PC host and 3D racing game
- `/controller.html` — phone controller
- Three.js, GSAP, Vite, Supabase Realtime

The app uses the existing QUARTER Supabase project and its `ir_tracks`, `ir_cars`, and `ir_race_results` tables. Only the Supabase publishable key is used in client code; do not add a service-role key.

## Prototype boundary
Realtime rooms are public and room codes are join links, not authentication. The host is client-side; this is not yet a server-authoritative competitive racing system.
