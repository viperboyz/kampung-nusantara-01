// Adegan screenshot di balik ?shot=map|pasar|ojek|airterjun.
// Tiap adegan menata dunia nyata (posisi pemain, motor, progres tugas, jam)
// lalu mengembalikan layar yang digambar — frame-nya adalah permainan yang
// sesungguhnya, bukan gambar tempelan, dan seed yang sama memberi frame sama.

import { SCREEN_PLAY, SCREEN_MAP } from './render.js';

function complete(world, ids) {
  for (const q of world.quests) {
    if (ids.includes(q.id)) q.done = true;
  }
  world.score = world.quests
    .filter((q) => q.done)
    .reduce((sum, q) => sum + (q.kind === 'delivery' ? 100 : q.kind === 'item' ? 50 : 80), 0);
}

/**
 * Tata `world` ke adegan bernama (map, pasar, ojek, airterjun; selain itu map)
 * dan kembalikan layar yang harus digambar di atasnya.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'pasar') {
    // Budi jalan kaki di Pasar Pagi, satu paket sudah terantar, rute ke Warung Kopi.
    complete(world, ['d1']);
    world.player.x = 700;
    world.player.y = 1060;
    world.player.dir = 1;
    world.player.moving = true;
    world.motor.x = 1130;
    world.motor.y = 1250;
    world.hour = 8.5;
    world.activeIndex = 1; // d2: Warung Kopi
    return { screen: SCREEN_PLAY, overview: false };
  }
  if (name === 'ojek') {
    // Budi naik ojek di jalan utama, garis rute menuju Pelabuhan.
    complete(world, ['d1', 'i4']);
    world.player.x = 1800;
    world.player.y = 1175;
    world.player.riding = true;
    world.motor.x = 1800;
    world.motor.y = 1175;
    world.hour = 12;
    world.activeIndex = 2; // d3: Pelabuhan
    return { screen: SCREEN_PLAY, overview: false };
  }
  if (name === 'airterjun') {
    // Sore di Air Terjun: 7 dari 10 tugas selesai, panel tugas penuh centang.
    complete(world, ['d1', 'd2', 'i1', 'i2', 'i3', 'i4', 'v1']);
    world.player.x = 2500;
    world.player.y = 560;
    world.player.dir = -1;
    world.motor.x = 2530;
    world.motor.y = 640;
    world.hour = 16;
    world.activeIndex = 2; // d3: Pelabuhan
    return { screen: SCREEN_PLAY, overview: false };
  }
  // map (cover): seluruh desa dalam satu frame, pagi hari.
  world.player.x = 1000;
  world.player.y = 1180;
  world.hour = 7.5;
  return { screen: SCREEN_MAP, overview: true };
}
