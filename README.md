# Kampung Nusantara — Jelajah Desa

[![Make the best open world game](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Rank](https://make.fun/badge/best-open-world-game-20261224-0000/viperboyz/kampung-nusantara-01/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![Reward](https://make.fun/badge/best-open-world-game-20261224-0000/viperboyz/kampung-nusantara-01/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Game open world 2D orisinal untuk bounty make.fun
"[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000)".

Satu desa Indonesia yang bisa dijelajahi jalan kaki atau naik ojek:
jalan utama dan jalan tanah, sawah, sungai dengan jembatan, pantai,
bukit, dan hutan. Delapan landmark — Pasar Pagi, Masjid Al-Ikhlas,
Balai Desa, Air Terjun, Pelabuhan, Warung Kopi, Lapangan, dan Pohon
Beringin — plus sepuluh tugas: antar 3 paket, cari 5 barang hilang
warga, dan bantu 2 warga. Minimap dan garis rute kuning menuntun ke
tugas aktif; waktu berjalan dari pagi ke siang lalu sore. Semua gambar
digambar prosedural dengan canvas, semua suara disintesis WebAudio:
tanpa file luar, tanpa network.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open
http://localhost:8080). No server, no network, no files outside `game/` —
everything is drawn and synthesized in code.

- **Keyboard:** WASD / panah bergerak · Shift lari · E naik/turun motor ·
  Spasi bicara dengan warga · Q ganti tugas aktif · M suara · P jeda · R ulangi
- **Mouse:** klik di dunia untuk berjalan ke titik itu

Antar paket +100, barang hilang +50, bantu warga +80, bonus cepat sampai
+2 per detik di bawah 5 menit. Selesaikan semua 10 tugas untuk layar
menang. Skor terbaik tersimpan di browser.

## Files

- `main.ts` — the entry program: copies `game/` and `screenshots/`
  into the output directory and writes `dossier.json`.
- `vendor/makefun-game.ts` — make.fun's vendored library, unchanged.
- `game/index.html` — the page; loads `src/main.js` as a module.
- `game/src/config.js` — all tuning: world, landmarks, quests, palettes.
- `game/src/random.js` — seeded RNG so the world is identical every run.
- `game/src/audio.js` — WebAudio-synthesized ambience, no audio files.
- `game/src/input.js` — keyboard and click-to-move handling.
- `game/src/world.js` — terrain, collision, motorbike, and the 10 quests.
- `game/src/render.js` — canvas drawing: terrain, landmarks, minimap, HUD.
- `game/src/shots.js` — the four staged screenshot scenes.
- `game/src/main.js` — the game loop, screens, and screenshot mode.
