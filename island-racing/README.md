# Island Racing — PC Host + Phone Controller

Starter build 0.1.0. Laptop runs the 3D race; phones join with a six-character room code and act as touch controllers. Multiplayer messages use Supabase Realtime Broadcast. Catalog and race results are stored in the existing QUARTER Supabase project.

## Included
- Browser 3D island scene and chase camera (Three.js)
- Pixelated render presentation and arcade driving prototype
- PC keyboard fallback
- Phone steering wheel, throttle, brake, drift and nitro controls
- Room code / QR pairing
- Supabase Realtime room channel
- Track/car catalog and race result tables

## Run locally
1. Install Node.js 20 or later.
2. In this folder run `npm install` then `npm run dev -- --host 0.0.0.0`.
3. Open the Vite URL on the laptop. For phone testing, use the laptop's LAN IP and the same Wi-Fi network, then open `/controller/controller.html?room=ROOMCODE`.
4. For public online play, deploy the static app to Vercel and use the same Supabase project. Set the controller URL to the deployed domain when using HTTPS.

## Supabase
Project URL and publishable key are in `assets/js/config.js`. The publishable key is intended for browser use; never put a `service_role` or secret key in this file. Tables `ir_tracks`, `ir_cars`, and `ir_race_results` are created and seeded in the existing project. Realtime is used for ephemeral room messages, not for storing every steering update.

## Important prototype limitations
- This is a playable foundation, not a finished commercial multiplayer racer. Car movement, lap detection, track collision, remote opponent interpolation, anti-cheat, reconnection, room cleanup, and authoritative race validation need another development pass.
- The initial network model uses public Realtime Broadcast room names. Treat room codes as join links, not private security credentials. Add server-authoritative room membership before a public competitive release.
- Browser-to-browser Broadcast latency depends on network quality. A dedicated authoritative WebSocket game server is recommended before ranked racing.
