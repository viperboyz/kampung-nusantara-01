// Dunia desa dan aturannya: medan, tabrakan, motor ojek, dan 10 tugas.
// Semua penempatan pohon/rumah/bunga deterministik dari seed, jadi dunia
// yang sama muncul di setiap permainan dan screenshot bisa diulang.

import {
  WORLD, PLAYER, RIVER, SEA, SAND, ROADS, LANDMARKS, SAWAH, HILLS,
  FORESTS, DELIVERIES, LOST_ITEMS, VILLAGERS, SCORE, GAME_START_HOUR,
  SECONDS_PER_GAME_HOUR,
} from './config.js';
import { mulberry32, randInt } from './random.js';

export const EVENT_PICKUP = 1;
export const EVENT_DELIVER = 2;
export const EVENT_TALK = 4;
export const EVENT_WIN = 8;
export const EVENT_MOUNT = 16;

const TREE_R = 14;
const HOUSE_R = 26;

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

/** Apakah titik (x,y) berada di air (sungai di luar jembatan, atau laut). */
export function inWater(x, y) {
  if (x >= RIVER.x && x <= RIVER.x + RIVER.width) {
    if (y >= RIVER.bridgeY && y <= RIVER.bridgeY + RIVER.bridgeHeight) return false;
    return true;
  }
  if (x >= SEA.x) return true;
  return false;
}

function circleHitsRect(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function onRoad(x, y) {
  return ROADS.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
}

function nearLandmark(x, y, margin) {
  return LANDMARKS.some((l) => {
    const dx = x - l.x;
    const dy = y - l.y;
    return dx * dx + dy * dy < (l.r + margin) * (l.r + margin);
  });
}

function inSawah(x, y) {
  return SAWAH.some((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
}

function inForest(x, y) {
  return FORESTS.some((f) => x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h);
}

function inHill(x, y) {
  return HILLS.some((h) => {
    const dx = x - h.x;
    const dy = y - h.y;
    return dx * dx + dy * dy < h.r * h.r;
  });
}

export class World {
  constructor(seed = 1) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    const rand = mulberry32(this.seed * 2654435761);
    this.trees = [];
    this.houses = [];
    this.flowers = [];
    this.grassTufts = [];

    // Pohon: di hutan rapat, di luar hutan jarang; jangan di jalan, landmark,
    // sawah, sungai, laut, atau bukit.
    for (let i = 0; i < 900; i += 1) {
      const x = rand() * WORLD.width;
      const y = rand() * WORLD.height;
      if (inWater(x, y) || onRoad(x, y) || nearLandmark(x, y, 60) || inSawah(x, y) || inHill(x, y)) continue;
      const forest = inForest(x, y);
      if (!forest && rand() < 0.93) continue;
      if (this.trees.some((t) => (t.x - x) ** 2 + (t.y - y) ** 2 < 46 * 46)) continue;
      this.trees.push({ x, y, r: TREE_R, shade: rand() });
    }
    // Rumah-rumah kecil warga di sepanjang jalan utama.
    const houseSpots = [
      [700, 1060], [900, 1060], [1400, 1060], [1700, 1060], [2000, 1060],
      [700, 1300], [1500, 1300], [1900, 1300], [1080, 700], [1080, 1600],
      [1080, 1900], [1350, 700], [2600, 1060], [2900, 1060],
    ];
    for (const [x, y] of houseSpots) {
      if (inWater(x, y)) continue;
      this.houses.push({ x, y, w: 64, h: 52 });
    }
    // Bunga dan rumpun rumput hias (tidak menghalangi).
    for (let i = 0; i < 240; i += 1) {
      const x = rand() * WORLD.width;
      const y = rand() * WORLD.height;
      if (inWater(x, y) || onRoad(x, y) || inSawah(x, y) || nearLandmark(x, y, 40)) continue;
      this.flowers.push({ x, y, color: rand() < 0.5 ? '#e86a8a' : '#f2e14c' });
    }
    for (let i = 0; i < 500; i += 1) {
      const x = rand() * WORLD.width;
      const y = rand() * WORLD.height;
      if (inWater(x, y) || onRoad(x, y)) continue;
      this.grassTufts.push({ x, y });
    }

    this.player = { x: 1080, y: 1180, dir: 1, moving: false, riding: false, run: false };
    this.motor = { x: 1130, y: 1250 };
    this.clickTarget = null;
    this.elapsed = 0;
    this.hour = GAME_START_HOUR;
    this.score = 0;
    this.win = false;
    this.winBonus = 0;
    this.toasts = [];
    this.activeIndex = 0;

    this.quests = [];
    for (const d of DELIVERIES) {
      const lm = landmarkById(d.target);
      this.quests.push({ kind: 'delivery', id: d.id, name: d.name, text: d.text, tx: lm.x, ty: lm.y, label: lm.name, done: false });
    }
    for (const item of LOST_ITEMS) {
      this.quests.push({ kind: 'item', id: item.id, name: item.name, text: `Cari ${item.name} ${item.hint}`, tx: item.x, ty: item.y, label: item.name, done: false, ix: item.x, iy: item.y });
    }
    for (const v of VILLAGERS) {
      this.quests.push({ kind: 'help', id: v.id, name: v.name, text: v.task, tx: v.x, ty: v.y, label: v.name, done: false, vx: v.x, vy: v.y, line: v.line });
    }
  }

  get doneCount() {
    return this.quests.filter((q) => q.done).length;
  }

  get totalQuests() {
    return this.quests.length;
  }

  /** Tugas aktif: yang pertama belum selesai, atau yang dipilih dengan Q. */
  activeQuest() {
    if (this.quests[this.activeIndex] && !this.quests[this.activeIndex].done) return this.quests[this.activeIndex];
    const next = this.quests.find((q) => !q.done);
    if (next) this.activeIndex = this.quests.indexOf(next);
    return next || null;
  }

  cycleQuest() {
    const open = this.quests.map((q, i) => i).filter((i) => !this.quests[i].done);
    if (open.length === 0) return;
    const pos = open.indexOf(this.activeIndex);
    this.activeIndex = open[(pos + 1) % open.length];
  }

  phase() {
    if (this.hour < 11) return 'Pagi';
    if (this.hour < 15) return 'Siang';
    return 'Sore';
  }

  toast(text) {
    this.toasts.push({ text, t: 0 });
    if (this.toasts.length > 3) this.toasts.shift();
  }

  /** Coba pindahkan lingkaran (x,y,r) sejauh (dx,dy); kembalikan posisi baru. */
  moveWithCollision(x, y, r, dx, dy) {
    let nx = x + dx;
    let ny = y + dy;
    nx = Math.max(r, Math.min(WORLD.width - r, nx));
    ny = Math.max(r, Math.min(WORLD.height - r, ny));
    // Air menghalangi (jembatan dan pantai sudah dikecualikan di inWater).
    if (inWater(nx, y) || inWater(x, ny)) {
      if (!inWater(nx, ny)) { nx = x; ny = y; }
      else if (!inWater(nx, y)) ny = y;
      else if (!inWater(x, ny)) nx = x;
      else { nx = x; ny = y; }
    }
    const blocked = (px, py) => {
      for (const h of HILLS) {
        const ddx = px - h.x;
        const ddy = py - h.y;
        if (ddx * ddx + ddy * ddy < (h.r + r) * (h.r + r)) return true;
      }
      for (const t of this.trees) {
        const ddx = px - t.x;
        const ddy = py - t.y;
        if (ddx * ddx + ddy * ddy < (t.r + r) * (t.r + r)) return true;
      }
      for (const hs of this.houses) {
        if (circleHitsRect(px, py, r, hs)) return true;
      }
      for (const l of LANDMARKS) {
        if (l.block && circleHitsRect(px, py, r, l.block)) return true;
      }
      return false;
    };
    if (blocked(nx, y)) nx = x;
    if (blocked(x, ny)) ny = y;
    if (blocked(nx, ny)) { nx = x; ny = y; }
    return { x: nx, y: ny };
  }

  /**
   * Satu langkah simulasi. `input` = { move:{x,y}|null, run, clickWorld:{x,y}|null,
   * mount, talk, cycle }. Kembalikan bitmask EVENT_*.
   */
  step(dt, input) {
    if (this.win) return 0;
    let events = 0;
    this.elapsed += dt;
    this.hour = Math.min(18, GAME_START_HOUR + this.elapsed / SECONDS_PER_GAME_HOUR);
    for (const t of this.toasts) t.t += dt;
    this.toasts = this.toasts.filter((t) => t.t < 4.5);

    const p = this.player;
    if (input.clickWorld) this.clickTarget = input.clickWorld;

    // Naik / turun motor dengan E, hanya bila dekat motor.
    if (input.mount) {
      const d = Math.hypot(p.x - this.motor.x, p.y - this.motor.y);
      if (!p.riding && d < PLAYER.mountRange + 30) {
        p.riding = true;
        events |= EVENT_MOUNT;
        this.toast('Naik ojek! Lebih cepat, ikuti garis kuning.');
      } else if (p.riding) {
        p.riding = false;
        this.motor.x = p.x + 26;
        this.motor.y = p.y + 10;
        events |= EVENT_MOUNT;
        this.toast('Turun dari motor.');
      }
    }
    if (input.cycle) this.cycleQuest();

    // Arah gerak: tombol dulu, kalau tidak ada tombol pakai klik-tujuan.
    let mv = input.move;
    if (!mv && this.clickTarget) {
      const dx = this.clickTarget.x - p.x;
      const dy = this.clickTarget.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 12) this.clickTarget = null;
      else mv = { x: dx / dist, y: dy / dist };
    }
    const speed = p.riding ? PLAYER.motorSpeed : (input.run ? PLAYER.runSpeed : PLAYER.walkSpeed);
    p.moving = !!mv;
    p.run = input.run && !p.riding;
    if (mv) {
      if (Math.abs(mv.x) > 0.1) p.dir = mv.x > 0 ? 1 : -1;
      const next = this.moveWithCollision(p.x, p.y, PLAYER.radius, mv.x * speed * dt, mv.y * speed * dt);
      p.x = next.x;
      p.y = next.y;
      if (p.riding) {
        this.motor.x = p.x;
        this.motor.y = p.y;
      }
    }

    // Bicara dengan warga (Spasi) bila cukup dekat.
    if (input.talk) {
      for (const q of this.quests) {
        if (q.kind !== 'help' || q.done) continue;
        const d = Math.hypot(p.x - q.vx, p.y - q.vy);
        if (d < 90) {
          q.done = true;
          this.score += SCORE.help;
          events |= EVENT_TALK;
          this.toast(`${q.line} (+${SCORE.help})`);
        }
      }
    }

    // Barang hilang: cukup berjalan melewatinya.
    for (const q of this.quests) {
      if (q.kind !== 'item' || q.done) continue;
      if (Math.hypot(p.x - q.ix, p.y - q.iy) < 34) {
        q.done = true;
        this.score += SCORE.item;
        events |= EVENT_PICKUP;
        this.toast(`Ketemu ${q.name}! (+${SCORE.item})`);
      }
    }
    // Antar paket: masuk zona landmark tujuan.
    for (const q of this.quests) {
      if (q.kind !== 'delivery' || q.done) continue;
      const target = LANDMARKS.find((l) => l.name === q.label);
      if (target && Math.hypot(p.x - target.x, p.y - target.y) < target.r * 0.85) {
        q.done = true;
        this.score += SCORE.delivery;
        events |= EVENT_DELIVER;
        this.toast(`${q.name} sampai di ${target.name}! (+${SCORE.delivery})`);
      }
    }

    if (this.doneCount === this.totalQuests) {
      this.win = true;
      this.winBonus = Math.max(0, SCORE.winBonusCapSeconds - Math.floor(this.elapsed)) * SCORE.winBonusPerSecond;
      this.score += this.winBonus;
      events |= EVENT_WIN;
    }
    return events;
  }
}
