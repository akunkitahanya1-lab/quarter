# ISLAND RACING — point.md (30 Des 2026)

## Ringkasan
Game balap 3D multiplayer (Three.js via esm.sh, Supabase Realtime, controller HP via QR). Upgrade, BUKAN bikin ulang.
Aturan: jangan ubah assets/js/config.js; jangan ubah controller/multiplayer/fisika; 8 mobil (3 manual, 5 AI) tetap.
Aturan kerja: update point.md tiap selesai 1 tugas; sebelum chat habis, update lalu kabari.

## Selesai (tahap 1)
- solo-core.js: peta MAP_K=1.8 (area ±3x), S-curve baru (selain kota), jalan HALF_WIDTH 9→11
- solo-scene.js: pulau/laut/gunung diperbesar, perbukitan, guardrail, pohon & batu 3x, fog & jarak pandang
- pixel-art.js: toonMat jadi PBR (MeshStandardMaterial)
- car-models.js: cat clearcoat (material saja)
- scene.js: environment map, bayangan lembut (mati di layar sentuh), tone mapping, antialias, resolusi naik

## Status tes
Lolos node --check dan cek lintasan tidak tumpang tindih. BELUM dites di browser, multiplayer, maupun FPS.

## Belum selesai
- Desain ulang geometri 8 mobil, velg, interior, lampu rem/mundur, animasi suspensi/body roll
- Aspal PBR (normal/roughness map, bekas ban), rambu, checkpoint, gundukan
- Elevasi/tanjakan/banking/terowongan/jembatan (fisika masih 2D, perlu kerja di solo-core.js)
- Vegetasi beragam, bangunan pantai, tebing, fasilitas balap
- Kamera, LOD, pilihan kualitas grafis, QA penuh

## Langkah selanjutnya
1. Jalankan: npm install && npm run dev -- --host 0.0.0.0, cek console, FPS, balapan solo & via HP
2. Desain ulang car-models.js (satu per satu)
3. Detail jalan, lalu lingkungan, kamera, performa

## Brief asli (inti prioritas)
Peta 3-5x → jalan → 8 mobil → PBR → cahaya/bayangan → lingkungan → kamera → performa (target 60 FPS, Android) → tes multiplayer.

## Stage 01 lingkungan (30 Des 2026)
- assets/js/world.js (baru): terrain ±3,8x, pantai/tebing, vegetasi instancing+LOD, landmark; dipakai solo & multiplayer lewat solo-scene.js
- preview.html + assets/js/preview.js; build-preview.py membuat island-racing-preview.html
- BELUM dites di browser/FPS/multiplayer. Terowongan dan jembatan belum ada. Jangan mulai Stage 02 sebelum disetujui.

## Stage 02 jalan 3D (30 Des 2026)
- assets/js/road.js (baru): elevasi, 6 lompatan (2 gap), permukaan, lebar; fisika vertikal dan AI di solo-core.js; mesh di solo-scene.js
- Tata letak coastline-loop baru; goy-city tetap datar
- Lolos simulasi Node (semua lintasan selesai 1 lap). BELUM dites di browser/HP/multiplayer/QR. Jangan mulai Stage 03.

## Stage 03 kendaraan (30 Des 2026)
- car-models.js ditulis ulang (8 siluet, interior, mesin, roda/cakram/kaliper); animasi bodi di placeCar; garage.html untuk inspeksi
- BELUM: HUD/tombol mobile, audio baru, LOD mobil. BELUM dites di browser/HP/multiplayer/QR. Jangan mulai Stage 04.
