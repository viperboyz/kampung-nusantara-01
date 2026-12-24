// Kampung Nusantara: Jelajah Desa — semua angka tuning dan warna di satu tempat.
// Dunia desa 3600x2400 px, kamera mengikuti pemain; layar logis 1280x720.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2400 };
export const STEP = 1 / 60;

/** 1 px dunia = 0,5 meter, dipakai untuk jarak rute di HUD. */
export const PX_TO_M = 0.5;

export const PLAYER = {
  radius: 16,
  walkSpeed: 210,
  runSpeed: 320,
  motorSpeed: 440,
  mountRange: 70,
};

export const GAME_START_HOUR = 7; // jam 07:00 pagi
/** Satu jam game per 90 detik nyata: pagi -> siang -> sore dalam satu sesi. */
export const SECONDS_PER_GAME_HOUR = 90;

export const SCORE = {
  delivery: 100,
  item: 50,
  help: 80,
  winBonusPerSecond: 2,
  winBonusCapSeconds: 300,
};

export const BEST_KEY = 'kampung-nusantara.best';

/** Sungai membelah desa utara-selatan; hanya jembatan yang bisa dilewati. */
export const RIVER = { x: 2280, width: 130, bridgeY: 1120, bridgeHeight: 170 };
/** Laut di ujung timur; pantai berpasir di depannya. */
export const SEA = { x: 3300 };
export const SAND = { x: 3180, width: 120 };

/** Jalan utama (aspal) dan jalan tanah penghubung antar landmark. */
export const ROADS = [
  { x: 60, y: 1130, w: 3480, h: 90, kind: 'aspal' }, // jalan utama timur-barat
  { x: 1155, y: 60, w: 90, h: 2280, kind: 'aspal' }, // jalan utama utara-selatan
  { x: 1155, y: 1600, w: 1050, h: 70, kind: 'tanah' }, // ke sawah selatan
  { x: 1245, y: 300, w: 70, h: 830, kind: 'tanah' }, // ke masjid & lapangan
  { x: 2280, y: 1130, w: 1020, h: 70, kind: 'tanah' }, // ke pelabuhan
  { x: 300, y: 300, w: 70, h: 830, kind: 'tanah' }, // ke bukit barat
  { x: 2500, y: 300, w: 70, h: 830, kind: 'tanah' }, // ke air terjun
];

/**
 * Landmark wajib. x,y = pusat; r = radius zona (masuk zona = tiba).
 * draw = nama gambar di render.js. block = kotak bangunan yang menghalangi jalan.
 */
export const LANDMARKS = [
  { id: 'pasar', name: 'Pasar Pagi', x: 700, y: 950, r: 150, draw: 'pasar', block: { x: 560, y: 830, w: 280, h: 110 } },
  { id: 'masjid', name: 'Masjid Al-Ikhlas', x: 1420, y: 420, r: 130, draw: 'masjid', block: { x: 1330, y: 330, w: 180, h: 120 } },
  { id: 'balai', name: 'Balai Desa', x: 1560, y: 1330, r: 130, draw: 'balai', block: { x: 1470, y: 1260, w: 180, h: 110 } },
  { id: 'airterjun', name: 'Air Terjun', x: 2580, y: 380, r: 150, draw: 'airterjun', block: null },
  { id: 'pelabuhan', name: 'Pelabuhan', x: 3350, y: 1250, r: 170, draw: 'pelabuhan', block: null },
  { id: 'warung', name: 'Warung Kopi', x: 950, y: 1330, r: 110, draw: 'warung', block: { x: 880, y: 1270, w: 140, h: 90 } },
  { id: 'lapangan', name: 'Lapangan', x: 850, y: 480, r: 170, draw: 'lapangan', block: null },
  { id: 'beringin', name: 'Pohon Beringin', x: 1950, y: 1980, r: 140, draw: 'beringin', block: null },
];

/** Sawah berpetak di selatan; bukit di barat laut; hutan tersebar. */
export const SAWAH = [
  { x: 1300, y: 1750, w: 420, h: 300 },
  { x: 1760, y: 1750, w: 420, h: 300 },
  { x: 1300, y: 2090, w: 880, h: 240 },
];
export const HILLS = [
  { x: 420, y: 320, r: 210 },
  { x: 900, y: 200, r: 150 },
  { x: 2580, y: 180, r: 190 },
];
export const FORESTS = [
  { x: 300, y: 1500, w: 420, h: 500 },
  { x: 1950, y: 700, w: 260, h: 300 },
  { x: 2900, y: 1700, w: 300, h: 420 },
];

/** Tiga paket yang harus diantar ke landmark tujuan. */
export const DELIVERIES = [
  { id: 'd1', name: 'Paket untuk Pak RT', target: 'balai', text: 'Antar paket ke Balai Desa' },
  { id: 'd2', name: 'Paket obat Bu Sari', target: 'warung', text: 'Antar paket obat ke Warung Kopi' },
  { id: 'd3', name: 'Paket ikan Pak Nelayan', target: 'pelabuhan', text: 'Antar paket ikan ke Pelabuhan' },
];

/** Lima barang hilang warga yang tersebar di desa. */
export const LOST_ITEMS = [
  { id: 'i1', name: 'Sandal Jepit', x: 830, y: 560, hint: 'di dekat Lapangan' },
  { id: 'i2', name: 'Topi Caping', x: 1500, y: 1900, hint: 'di tengah Sawah' },
  { id: 'i3', name: 'Layang-layang', x: 500, y: 560, hint: 'di kaki Bukit' },
  { id: 'i4', name: 'Keranjang Sayur', x: 620, y: 1080, hint: 'di Pasar Pagi' },
  { id: 'i5', name: 'Kunci Motor', x: 2310, y: 1240, hint: 'di Jembatan' },
];

/** Dua warga yang butuh bantuan — dekati lalu tekan Spasi untuk bicara. */
export const VILLAGERS = [
  { id: 'v1', name: 'Pak Tani', x: 1650, y: 1880, task: 'Bantu Pak Tani panen di sawah', line: 'Terima kasih, Nak! Padi ini berat sekali.' },
  { id: 'v2', name: 'Mbok Darmi', x: 780, y: 970, task: 'Bantu Mbok Darmi angkat dagangan', line: 'Alhamdulillah, daganganku sudah rapi. Makasih ya!' },
];

export const PALETTE = {
  grass: '#7fae56',
  grassDark: '#6f9c4a',
  grassLight: '#8cb864',
  sawah: '#5da24a',
  sawahWater: '#7fc4a8',
  roadAspal: '#5b5b60',
  roadAspalLine: '#e8d44d',
  roadTanah: '#b98d5a',
  river: '#4a90c2',
  sea: '#3f7fb8',
  sand: '#e3cf9a',
  hill: '#8a7a5a',
  hillTop: '#a08a68',
  tree: '#2f7a33',
  treeDark: '#256627',
  houseWall: '#f2e3c6',
  houseRoof: '#b5543a',
  mosque: '#f5f0e1',
  mosqueDome: '#2e8b6a',
  marketAwning: ['#d94f3d', '#e8a13c', '#3d7ab8'],
  playerShirt: '#e74c3c',
  playerSkin: '#e8b88a',
  motor: '#2c6fb8',
  panel: 'rgba(20, 28, 20, 0.82)',
  panelBorder: 'rgba(255,255,255,0.25)',
  text: '#f5f2e8',
  muted: '#c9c2ae',
  accent: '#ffd94d',
  route: '#ffd94d',
  water: '#4a90c2',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
