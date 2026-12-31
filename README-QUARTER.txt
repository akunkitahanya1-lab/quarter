QUARTER GAME STATION — NOVEMBER 2026
=====================================

Struktur paket:
- `index.html` di root `quarter_web/` — halaman utama QUARTER WEB.
- `game/catalog.js` — dokumen katalog Game Station yang ditanam ke iframe.
- `game/intro.js` — intro pembukaan; pada HP portrait, intro menunggu sampai layar landscape.
- Space War/ — launcher, game JavaScript, CSS, dan artwork.
- bayang bayang kematian/ — launcher, game JavaScript, CSS, dan artwork.
- i think my dream is real/ — launcher, game JavaScript, CSS, dan artwork.
- labirin lapar/ — launcher, game JavaScript, CSS, dan artwork.

Are They Real? sengaja tidak disertakan dalam paket ini sesuai permintaan renovasi terpisah.

Tanggal rilis katalog:
- Space War — 8 November 2026 (Luxury Game)
- I Think My Dream Is Real — 14 November 2026 (Ilham Dev)
- Labirin Lapar — 21 November 2026 (Ilham Dev)
- Bayang-Bayang Kematian — 27 November 2026 (Ilham Dev)

Menjalankan:
1. Ekstrak seluruh folder `quarter_web`.
2. Jalankan `index.html` dari root melalui hosting statis/server lokal.
3. Buka menu Game Station di QUARTER WEB. Katalog dimuat dari `game/catalog.js` ke iframe.
4. Jangan memindahkan file launcher atau folder game secara terpisah karena path relatif dipakai untuk memuat aset.

Perubahan utama:
- Tema Blue Night dengan opsi Blue Light dan Retro CRT di header.
- Empat game terdaftar melalui satu katalog, dengan tanggal rilis dan developer masing-masing.
- Game Are They Real dihapus dari daftar, script, dan paket.
- Intro HP menunggu orientasi landscape sebelum animasi dimulai.
- Kontrol sentuh Bayang-Bayang Kematian diberi jarak dan transparansi; pemetaan gamepad browser ditambahkan.
- Pemetaan gamepad browser ditambahkan ke Space War, Bayang-Bayang Kematian, dan I Think My Dream Is Real; Labirin Lapar sudah memiliki dukungan gamepad pada kode sumbernya.
- Loop render Space War dihentikan saat game ditutup agar tidak terus memakai frame CPU di katalog.
- Pencarian katalog, launcher, dan jalur script diperiksa.

Catatan kompatibilitas:
- Dukungan gamepad bergantung pada browser, sistem operasi, dan cara controller dipasangkan. Hubungkan controller melalui Bluetooth/USB terlebih dahulu, lalu buka game di browser yang mendukung Gamepad API.
- Fullscreen dan penguncian orientasi bergantung pada izin browser dan perangkat. Jika browser menolak fullscreen/orientation lock, game tetap dapat dijalankan dengan orientasi manual.
- Pemeriksaan otomatis JavaScript (node --check) lulus untuk seluruh 9 file JavaScript yang dipakai oleh empat game dan intro, serta dua script inline index.html. Pemeriksaan ini bukan pengganti uji main langsung di setiap perangkat.


=== PEMBARUAN v 0.7 (28 November 2026) ===
Katalog Game Station kini tertanam di game/catalog.js (tidak ada file HTML baru) dan tampil dalam iframe layar penuh,
terpisah dari Quarter/Home/Explore (11 tema Quarter tidak berlaku di sini).
Tiga tampilan Game Station (pilihan DISPLAY di header, disimpan di localStorage "qgs-display"):
1. Dark Neon Gaming  — hitam pekat, hijau neon, glow, kartu membulat, hover animasi.
2. Premium Glassmorphism — abu gelap, panel kaca blur, gradient lembut, gambar besar, navigasi minimalis.
3. Modern Editorial Gaming — hitam-putih, layout asimetris, banner besar, tipografi tebal, aksen warna per game.

Empat game baru (folder masing-masing, file game.js/game.css asli tidak diubah):
- manuk-mumbul/ Manuk Mumbul — Farhan Pixel — v1.0 — 28 November 2026
- last-pixel/   Last Pixel    — kenDEV       — v1.0 — 28 November 2026
- pixel-rift/   Pixel Rift    — kenDEV       — v1.0 — 28 November 2026
- space-force/  Space Force   — kenDEV       — v1.0 — 28 November 2026
Tiap game berjalan di iframe terisolasi yang dibuat lewat JavaScript (game/frame-launcher.js, srcdoc).

Menambah game baru gaya ini: tambah folder game, satu entri di GAMES (frame-launcher.js), satu objek di
window.GAME_STATION_GAMES (di dalam string katalog pada catalog.js), dan warna aksen --gacc (CSS di catalog.js).


CATATAN INTEGRASI QUARTER WEB v0.9
- Game Station tetap berjalan sebagai katalog mandiri di iframe layar penuh.
- Tombol Explore Games sekarang memanggil scrollIntoView langsung menuju katalog game (#games), bukan mengandalkan navigasi anchor default.
- Versi website utama menjadi v0.9; versi dan file gameplay setiap game tidak diubah.
