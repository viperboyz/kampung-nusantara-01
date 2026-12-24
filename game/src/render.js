// Semua gambar di canvas: medan desa, 8 landmark, pemain & motor ojek,
// garis rute, minimap, HUD tugas, dan layar judul / jeda / menang.
// Tidak ada gambar atau font dari luar — semuanya digambar dari kode.

import {
  VIEW, WORLD, RIVER, SEA, SAND, ROADS, LANDMARKS, SAWAH, HILLS,
  FORESTS, PALETTE, FONT,
} from './config.js';
import { inWater } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_WIN = 'win';
export const SCREEN_MAP = 'map';

const MINIMAP = { x: VIEW.width - 216, y: 12, w: 204, h: 136 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function textOutline(ctx, str, x, y, size, color, align = 'left') {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = { x: 0, y: 0 };
    /** Mode peta penuh untuk screenshot cover (seluruh desa dalam satu frame). */
    this.overview = false;
    this.time = 0;
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = VIEW.width * dpr;
    this.canvas.height = VIEW.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  updateCamera(world) {
    const p = world.player;
    this.camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
    this.camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
  }

  draw(world, screen, best) {
    const ctx = this.ctx;
    this.time += 1 / 60;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_MAP) {
      this.overview = true;
      this.drawWorld(ctx, world, false);
      this.drawMapCaption(ctx, world);
      return;
    }
    if (screen === SCREEN_TITLE) {
      this.drawWorld(ctx, world, true);
      this.drawTitle(ctx, best);
      return;
    }
    this.drawWorld(ctx, world, false);
    if (screen === SCREEN_PLAY) {
      this.drawHud(ctx, world);
    } else if (screen === SCREEN_PAUSE) {
      this.drawHud(ctx, world);
      this.drawPause(ctx);
    } else if (screen === SCREEN_WIN) {
      this.drawHud(ctx, world);
      this.drawWin(ctx, world, best);
    }
  }

  // ---------- dunia ----------

  drawWorld(ctx, world, titleBackdrop) {
    const scale = this.overview ? Math.min(VIEW.width / WORLD.width, VIEW.height / WORLD.height) : 1;
    const ox = this.overview ? (VIEW.width - WORLD.width * scale) / 2 : -this.camera.x;
    const oy = this.overview ? (VIEW.height - WORLD.height * scale) / 2 : -this.camera.y;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    const vx = this.overview ? 0 : this.camera.x - 40;
    const vy = this.overview ? 0 : this.camera.y - 40;
    const vw = this.overview ? WORLD.width : VIEW.width + 80;
    const vh = this.overview ? WORLD.height : VIEW.height + 80;

    // Rumput dasar + belang acak.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(vx, vy, vw, vh);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 90; i += 1) {
      const gx = ((i * 397) % WORLD.width);
      const gy = ((i * 631) % WORLD.height);
      if (gx < vx || gx > vx + vw || gy < vy || gy > vy + vh) continue;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 60 + (i % 5) * 14, 34 + (i % 3) * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sawah berpetak.
    for (const s of SAWAH) {
      ctx.fillStyle = PALETTE.sawah;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = '#8a6b45';
      ctx.lineWidth = 4;
      ctx.strokeRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = PALETTE.sawahWater;
      ctx.lineWidth = 2;
      for (let gx = s.x + 40; gx < s.x + s.w; gx += 80) {
        ctx.beginPath(); ctx.moveTo(gx, s.y); ctx.lineTo(gx, s.y + s.h); ctx.stroke();
      }
      for (let gy = s.y + 50; gy < s.y + s.h; gy += 60) {
        ctx.beginPath(); ctx.moveTo(s.x, gy); ctx.lineTo(s.x + s.w, gy); ctx.stroke();
      }
    }
    // Laut + pantai.
    ctx.fillStyle = PALETTE.sand;
    ctx.fillRect(SAND.x, 0, SAND.width, WORLD.height);
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(SEA.x, 0, WORLD.width - SEA.x, WORLD.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let wy = 60; wy < WORLD.height; wy += 130) {
      ctx.beginPath();
      ctx.moveTo(SEA.x + 30, wy);
      ctx.quadraticCurveTo(SEA.x + 70, wy + 14, SEA.x + 110, wy);
      ctx.stroke();
    }
    // Sungai + jembatan.
    ctx.fillStyle = PALETTE.river;
    ctx.fillRect(RIVER.x, 0, RIVER.width, WORLD.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let wy = 40; wy < WORLD.height; wy += 90) {
      ctx.beginPath(); ctx.moveTo(RIVER.x + 30, wy); ctx.lineTo(RIVER.x + 100, wy + 30); ctx.stroke();
    }
    ctx.fillStyle = '#a9805a';
    ctx.fillRect(RIVER.x - 12, RIVER.bridgeY, RIVER.width + 24, RIVER.bridgeHeight);
    ctx.fillStyle = '#7a5a38';
    for (let bx = RIVER.x - 12; bx < RIVER.x + RIVER.width + 24; bx += 26) {
      ctx.fillRect(bx, RIVER.bridgeY, 4, RIVER.bridgeHeight);
    }
    // Jalan.
    for (const r of ROADS) {
      ctx.fillStyle = r.kind === 'aspal' ? PALETTE.roadAspal : PALETTE.roadTanah;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (r.kind === 'aspal') {
        ctx.strokeStyle = PALETTE.roadAspalLine;
        ctx.lineWidth = 3;
        ctx.setLineDash([26, 22]);
        ctx.beginPath();
        if (r.w > r.h) { ctx.moveTo(r.x, r.y + r.h / 2); ctx.lineTo(r.x + r.w, r.y + r.h / 2); }
        else { ctx.moveTo(r.x + r.w / 2, r.y); ctx.lineTo(r.x + r.w / 2, r.y + r.h); }
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    // Bukit.
    for (const h of HILLS) {
      ctx.fillStyle = PALETTE.hill;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.hillTop;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6f7f5a';
      ctx.beginPath(); ctx.arc(h.x - h.r * 0.3, h.y + h.r * 0.3, h.r * 0.25, 0, Math.PI * 2); ctx.fill();
    }
    // Bunga & rumput hias.
    for (const f of world.flowers) {
      if (f.x < vx || f.x > vx + vw || f.y < vy || f.y > vy + vh) continue;
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(f.x, f.y, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (const g of world.grassTufts) {
      if (g.x < vx || g.x > vx + vw || g.y < vy || g.y > vy + vh) continue;
      ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - 3, g.y - 8); ctx.moveTo(g.x + 3, g.y); ctx.lineTo(g.x + 5, g.y - 7); ctx.stroke();
    }
    // Rumah warga.
    for (const h of world.houses) {
      ctx.fillStyle = PALETTE.houseWall;
      ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.fillStyle = PALETTE.houseRoof;
      ctx.beginPath();
      ctx.moveTo(h.x - 6, h.y);
      ctx.lineTo(h.x + h.w / 2, h.y - 22);
      ctx.lineTo(h.x + h.w + 6, h.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(h.x + h.w / 2 - 7, h.y + h.h - 22, 14, 22);
    }
    // Landmark.
    for (const l of LANDMARKS) this.drawLandmark(ctx, l, world);
    // Pohon (di atas rumput, di bawah pemain supaya terasa 2D top-down).
    for (const t of world.trees) {
      if (t.x < vx - 30 || t.x > vx + vw + 30 || t.y < vy - 30 || t.y > vy + vh + 30) continue;
      ctx.fillStyle = t.shade < 0.5 ? PALETTE.tree : PALETTE.treeDark;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r + 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a3220';
      ctx.beginPath(); ctx.arc(t.x, t.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    // Barang hilang (berkilau).
    const pulse = 0.6 + 0.4 * Math.sin(this.time * 4);
    for (const q of world.quests) {
      if (q.kind !== 'item' || q.done) continue;
      ctx.fillStyle = `rgba(255, 217, 77, ${0.25 + pulse * 0.3})`;
      ctx.beginPath(); ctx.arc(q.ix, q.iy, 26 + pulse * 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath(); ctx.arc(q.ix, q.iy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a6d00';
      text(ctx, '★', q.ix, q.iy + 1, 13, '#8a6d00', 'center', true);
    }
    // Warga.
    for (const q of world.quests) {
      if (q.kind !== 'help') continue;
      const bob = q.done ? 0 : Math.sin(this.time * 3 + q.vx) * 2;
      ctx.fillStyle = q.done ? '#9aa39a' : '#3a6fd8';
      ctx.beginPath(); ctx.arc(q.vx, q.vy + bob, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.playerSkin;
      ctx.beginPath(); ctx.arc(q.vx, q.vy - 4 + bob, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2e3c6';
      ctx.beginPath(); ctx.arc(q.vx, q.vy - 8 + bob, 10, Math.PI, 0); ctx.fill();
      if (!q.done) {
        text(ctx, '!', q.vx, q.vy - 32 + bob, 20, '#ffd94d', 'center', true);
        text(ctx, q.name, q.vx, q.vy + 30, 13, '#ffffff', 'center', true);
      }
    }
    // Motor ojek (terparkir atau dikendarai).
    this.drawMotor(ctx, world);
    // Pemain.
    this.drawPlayer(ctx, world);
    // Garis rute ke tugas aktif.
    const active = world.activeQuest();
    if (active && !world.win) {
      const p = world.player;
      ctx.strokeStyle = PALETTE.route;
      ctx.lineWidth = 5;
      ctx.setLineDash([16, 12]);
      ctx.lineDashOffset = -this.time * 40;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(active.tx, active.ty); ctx.stroke();
      ctx.setLineDash([]);
      const pr = 14 + Math.sin(this.time * 5) * 4;
      ctx.strokeStyle = PALETTE.route;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(active.tx, active.ty, pr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = PALETTE.route;
      ctx.beginPath(); ctx.arc(active.tx, active.ty, 5, 0, Math.PI * 2); ctx.fill();
      const dist = Math.round(Math.hypot(active.tx - p.x, active.ty - p.y) * 0.5);
      textOutline(ctx, `${active.label} · ${dist} m`, active.tx, active.ty - 30, 15, '#ffffff', 'center');
    }
    // Label landmark (di mode peta penuh selalu tampil; di permainan hanya yang dekat,
    // dan jangan sampai menabrak bar skor/jam di atas layar).
    for (const l of LANDMARKS) {
      if (!this.overview) {
        const d = Math.hypot(world.player.x - l.x, world.player.y - l.y);
        if (d > 420) continue;
        if (l.y - l.r - 8 - this.camera.y < 64) continue;
      }
      textOutline(ctx, l.name, l.x, l.y - l.r - 8, this.overview ? 34 : 15, '#ffffff', 'center');
    }
    // Tint waktu: sore menghangat.
    if (!titleBackdrop) {
      if (world.phase() === 'Sore') {
        ctx.fillStyle = 'rgba(255, 140, 60, 0.10)';
        ctx.fillRect(vx, vy, vw, vh);
      } else if (world.phase() === 'Siang') {
        ctx.fillStyle = 'rgba(255, 255, 220, 0.05)';
        ctx.fillRect(vx, vy, vw, vh);
      }
    }
    ctx.restore();
  }

  drawLandmark(ctx, l, world) {
    const { x, y } = l;
    ctx.save();
    ctx.translate(x, y);
    if (l.draw === 'pasar') {
      // Deretan los pasar dengan terpal warna-warni.
      for (let i = -1; i <= 1; i += 1) {
        const sx = i * 92;
        ctx.fillStyle = '#8a6b45';
        ctx.fillRect(sx - 34, -20, 68, 44);
        ctx.fillStyle = PALETTE.marketAwning[(i + 1) % 3];
        ctx.beginPath();
        ctx.moveTo(sx - 42, -20); ctx.lineTo(sx + 42, -20);
        ctx.lineTo(sx + 34, -44); ctx.lineTo(sx - 34, -44);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = i === 0 ? '#e86a4a' : i < 0 ? '#7fc24a' : '#f2c94c';
        for (let k = -1; k <= 1; k += 1) {
          ctx.beginPath(); ctx.arc(sx + k * 20, -6, 7, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = '#5a4632';
      ctx.beginPath(); ctx.arc(-120, 40, 5, 0, Math.PI * 2); ctx.fill();
    } else if (l.draw === 'masjid') {
      ctx.fillStyle = PALETTE.mosque;
      ctx.fillRect(-70, -30, 140, 70);
      ctx.fillStyle = PALETTE.mosqueDome;
      ctx.beginPath(); ctx.arc(0, -30, 42, Math.PI, 0); ctx.fill();
      ctx.fillRect(-42, -32, 84, 6);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(0, -78, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.mosque;
      ctx.fillRect(78, -110, 16, 150);
      ctx.fillStyle = PALETTE.mosqueDome;
      ctx.beginPath(); ctx.arc(86, -110, 12, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.beginPath(); ctx.arc(0, 14, 12, 0, Math.PI * 2); ctx.fill();
    } else if (l.draw === 'balai') {
      ctx.fillStyle = PALETTE.houseWall;
      ctx.fillRect(-80, -30, 160, 80);
      ctx.fillStyle = PALETTE.houseRoof;
      ctx.beginPath();
      ctx.moveTo(-90, -30); ctx.lineTo(0, -64); ctx.lineTo(90, -30); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(70, -64); ctx.lineTo(70, -110); ctx.stroke();
      ctx.fillStyle = '#d94f3d';
      ctx.beginPath(); ctx.moveTo(70, -110); ctx.lineTo(102, -100); ctx.lineTo(70, -90); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a4632';
      ctx.fillRect(-12, 16, 24, 34);
    } else if (l.draw === 'airterjun') {
      // Tebing + air jatuh + kolam.
      ctx.fillStyle = '#7a6a55';
      ctx.beginPath(); ctx.ellipse(0, -40, 110, 70, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8fae7a';
      ctx.beginPath(); ctx.ellipse(0, -90, 100, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cfe9f5';
      ctx.fillRect(-26, -70, 52, 110);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(-18, -70, 10, 110);
      ctx.fillRect(4, -70, 8, 110);
      ctx.fillStyle = '#7fc4d8';
      ctx.beginPath(); ctx.ellipse(0, 52, 80, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 52, 56, 15, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (l.draw === 'pelabuhan') {
      // Dermaga kayu + dua perahu di laut.
      ctx.fillStyle = '#8a6b45';
      ctx.fillRect(-150, -14, 200, 28);
      for (let px = -150; px < 50; px += 24) ctx.fillRect(px, -20, 4, 40);
      ctx.fillStyle = '#d94f3d';
      ctx.beginPath(); ctx.ellipse(90, 60, 52, 16, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2e3c6';
      ctx.fillRect(78, 20, 8, 42);
      ctx.fillStyle = '#2c6fb8';
      ctx.beginPath(); ctx.ellipse(150, -50, 44, 13, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8a13c';
      ctx.beginPath(); ctx.arc(150, -50, 5, 0, Math.PI * 2); ctx.fill();
    } else if (l.draw === 'warung') {
      ctx.fillStyle = '#8a6b45';
      ctx.fillRect(-56, -16, 112, 52);
      ctx.fillStyle = '#3d7ab8';
      ctx.beginPath();
      ctx.moveTo(-64, -16); ctx.lineTo(64, -16); ctx.lineTo(52, -44); ctx.lineTo(-52, -44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2e3c6';
      ctx.fillRect(-40, 8, 18, 14);
      ctx.fillRect(22, 8, 18, 14);
      ctx.fillStyle = '#5a4632';
      text(ctx, 'KOPI', 0, -58, 13, '#ffffff', 'center', true);
    } else if (l.draw === 'lapangan') {
      ctx.fillStyle = '#69a84f';
      ctx.beginPath(); ctx.ellipse(0, 0, 150, 90, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 150, 90, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -90); ctx.lineTo(0, 90); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#f2f2f2';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-150, -30); ctx.lineTo(-150, 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(150, -30); ctx.lineTo(150, 30); ctx.stroke();
    } else if (l.draw === 'beringin') {
      ctx.fillStyle = '#6a4a2a';
      ctx.fillRect(-14, -10, 28, 60);
      ctx.fillStyle = '#2f7a33';
      ctx.beginPath(); ctx.arc(0, -40, 78, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a8a3e';
      ctx.beginPath(); ctx.arc(-46, -18, 46, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(48, -16, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#256627';
      ctx.beginPath(); ctx.arc(0, -70, 40, 0, Math.PI * 2); ctx.fill();
    }
    // Lingkaran zona landmark (tipis, supaya zona tugas terbaca).
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.arc(0, 0, l.r, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawMotor(ctx, world) {
    const m = world.motor;
    const riding = world.player.riding;
    if (riding) return; // digambar menyatu dengan pemain di drawPlayer
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(-14, 8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, 8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.motor;
    rr(ctx, -18, -6, 38, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath(); ctx.arc(2, -8, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawPlayer(ctx, world) {
    const p = world.player;
    const bob = p.moving ? Math.sin(this.time * (p.riding ? 18 : 10)) * 2 : 0;
    ctx.save();
    ctx.translate(p.x, p.y + bob * 0.3);
    if (p.riding) {
      // Motor terlihat jelas di bawah pemain saat dikendarai.
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(-20, 12, 9, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(22, 12, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.motor;
      rr(ctx, -24, -6, 50, 15, 7);
      ctx.fill();
      ctx.fillStyle = '#e8e8e8';
      ctx.beginPath(); ctx.arc(8, -8, 6, 0, Math.PI * 2); ctx.fill();
    }
    // Bayangan.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 16, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Badan + kepala (top-down, menghadap kiri/kanan).
    ctx.fillStyle = PALETTE.playerShirt;
    ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath(); ctx.arc(p.dir * 3, -6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2a2a';
    ctx.beginPath(); ctx.arc(p.dir * 3, -9, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(p.dir * 8, -6, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Nama pemain.
    textOutline(ctx, 'Budi', p.x, p.y - 30, 13, '#ffffff', 'center');
  }

  // ---------- HUD ----------

  drawHud(ctx, world) {
    // Panel tugas (kiri atas).
    const panelW = 300;
    const panelH = 30 + world.quests.length * 24 + 8;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 12, 12, panelW, panelH, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1;
    rr(ctx, 12, 12, panelW, panelH, 10);
    ctx.stroke();
    text(ctx, `TUGAS  ${world.doneCount}/${world.totalQuests}`, 24, 30, 15, PALETTE.accent, 'left', true);
    const active = world.activeQuest();
    world.quests.forEach((q, i) => {
      const y = 52 + i * 24;
      const isActive = active === q;
      if (isActive) {
        ctx.fillStyle = 'rgba(255, 217, 77, 0.18)';
        ctx.fillRect(16, y - 11, panelW - 8, 22);
      }
      ctx.fillStyle = q.done ? '#7fc24a' : isActive ? PALETTE.accent : PALETTE.muted;
      ctx.font = `700 14px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(q.done ? '✓' : isActive ? '➤' : '○', 24, y);
      ctx.fillStyle = q.done ? PALETTE.muted : PALETTE.text;
      ctx.font = `400 13px ${FONT}`;
      const label = q.text.length > 34 ? q.text.slice(0, 33) + '…' : q.text;
      ctx.fillText(label, 46, y);
      if (q.done) {
        // Coret tugas selesai dengan garis sungguhan (bukan karakter ~~).
        const w = ctx.measureText(label).width;
        ctx.strokeStyle = PALETTE.muted;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(46, y); ctx.lineTo(46 + w, y); ctx.stroke();
      }
    });
    // Skor + jam (tengah atas).
    const hour = Math.floor(world.hour);
    const minute = Math.floor((world.hour - hour) * 60);
    const clock = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${world.phase()}`;
    textOutline(ctx, `Skor ${world.score}`, VIEW.width / 2 - 90, 28, 20, '#ffffff', 'left');
    textOutline(ctx, clock, VIEW.width / 2 + 60, 28, 20, '#ffffff', 'left');
    // Minimap.
    this.drawMinimap(ctx, world);
    // Petunjuk kontrol (kiri bawah).
    textOutline(ctx, 'WASD/Panah jalan · Shift lari · E naik/turun motor · Klik = jalan ke sana', 14, VIEW.height - 34, 13, '#ffffff', 'left');
    textOutline(ctx, 'Spasi bicara · Q ganti tugas · M suara · P jeda · R ulangi', 14, VIEW.height - 14, 13, '#ffffff', 'left');
    // Motor: petunjuk naik bila dekat.
    if (!world.player.riding) {
      const d = Math.hypot(world.player.x - world.motor.x, world.player.y - world.motor.y);
      if (d < 100) textOutline(ctx, 'Tekan E untuk naik motor', VIEW.width / 2, VIEW.height - 70, 16, PALETTE.accent, 'center');
    } else {
      textOutline(ctx, 'Naik ojek — tekan E untuk turun', VIEW.width / 2, VIEW.height - 70, 16, PALETTE.accent, 'center');
    }
    // Warga dekat: petunjuk bicara.
    for (const q of world.quests) {
      if (q.kind !== 'help' || q.done) continue;
      if (Math.hypot(world.player.x - q.vx, world.player.y - q.vy) < 90) {
        textOutline(ctx, `Tekan Spasi untuk bicara dengan ${q.name}`, VIEW.width / 2, VIEW.height - 96, 16, PALETTE.accent, 'center');
      }
    }
    // Toast (tengah bawah).
    world.toasts.forEach((t, i) => {
      const alpha = t.t > 3.5 ? Math.max(0, 4.5 - t.t) : 1;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.panel;
      const w = ctx.measureText(t.text).width + 36;
      rr(ctx, VIEW.width / 2 - w / 2, VIEW.height - 150 + i * 30, w, 26, 8);
      ctx.fill();
      text(ctx, t.text, VIEW.width / 2, VIEW.height - 137 + i * 30, 14, PALETTE.text, 'center');
      ctx.globalAlpha = 1;
    });
  }

  drawMinimap(ctx, world) {
    const { x, y, w, h } = MINIMAP;
    const sx = w / WORLD.width;
    const sy = h / WORLD.height;
    ctx.fillStyle = 'rgba(20, 28, 20, 0.88)';
    rr(ctx, x - 4, y - 4, w + 8, h + 8, 8);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = '#5d8a44';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#3f7fb8';
    ctx.fillRect(x + SEA.x * sx, y, w - SEA.x * sx, h);
    ctx.fillStyle = '#4a90c2';
    ctx.fillRect(x + RIVER.x * sx, y, RIVER.width * sx, h);
    ctx.strokeStyle = '#5b5b60';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y + 1175 * sy); ctx.lineTo(x + w, y + 1175 * sy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 1200 * sx, y); ctx.lineTo(x + 1200 * sx, y + h); ctx.stroke();
    for (const l of LANDMARKS) {
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    const active = world.activeQuest();
    if (active) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x + active.tx * sx, y + active.ty * sy, 6 + Math.sin(this.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#2c6fb8';
    ctx.beginPath(); ctx.arc(x + world.motor.x * sx, y + world.motor.y * sy, 3, 0, Math.PI * 2); ctx.fill();
    // Kamera terlihat sebagai kotak.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + this.camera.x * sx, y + this.camera.y * sy, VIEW.width * sx, VIEW.height * sy);
    // Pemain.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x + world.player.x * sx, y + world.player.y * sy, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + world.player.x * sx, y + world.player.y * sy, 4.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    text(ctx, 'PETA DESA', x + 2, y + h + 12, 11, PALETTE.muted, 'left', true);
  }

  // ---------- layar ----------

  /** Keterangan di bawah peta penuh (screenshot cover). */
  drawMapCaption(ctx, world) {
    ctx.fillStyle = 'rgba(10, 18, 12, 0.72)';
    rr(ctx, VIEW.width / 2 - 330, VIEW.height - 86, 660, 66, 10);
    ctx.fill();
    text(ctx, 'KAMPUNG NUSANTARA — PETA DESA', VIEW.width / 2, VIEW.height - 62, 20, '#ffd94d', 'center', true);
    text(ctx, 'Jelajahi jalan kaki atau naik ojek · 8 landmark · 10 tugas', VIEW.width / 2, VIEW.height - 34, 15, '#ffffff', 'center');
  }

  drawTitle(ctx, best) {
    ctx.fillStyle = 'rgba(10, 18, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'KAMPUNG NUSANTARA', VIEW.width / 2, 190, 56, '#ffd94d', 'center', true);
    text(ctx, 'Jelajah Desa', VIEW.width / 2, 250, 34, '#ffffff', 'center', true);
    text(ctx, 'Satu desa, sepuluh tugas. Antar paket, cari barang hilang,', VIEW.width / 2, 310, 19, PALETTE.text, 'center');
    text(ctx, 'dan bantu warga — jalan kaki atau naik ojek keliling desa.', VIEW.width / 2, 338, 19, PALETTE.text, 'center');
    text(ctx, 'Pasar Pagi · Masjid · Balai Desa · Air Terjun · Pelabuhan', VIEW.width / 2, 386, 16, PALETTE.muted, 'center');
    text(ctx, 'Warung Kopi · Lapangan · Pohon Beringin', VIEW.width / 2, 410, 16, PALETTE.muted, 'center');
    const blink = Math.sin(this.time * 3) > -0.2;
    if (blink) text(ctx, 'Tekan ENTER untuk mulai', VIEW.width / 2, 480, 24, '#ffffff', 'center', true);
    text(ctx, 'WASD / Panah bergerak · E naik motor · Spasi bicara · Q ganti tugas · M suara', VIEW.width / 2, 540, 15, PALETTE.muted, 'center');
    if (best > 0) text(ctx, `Skor terbaik: ${best}`, VIEW.width / 2, 580, 16, PALETTE.accent, 'center', true);
  }

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(10, 18, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'JEDA', VIEW.width / 2, 330, 48, '#ffffff', 'center', true);
    text(ctx, 'Tekan P atau Esc untuk lanjut · R untuk mulai dari awal', VIEW.width / 2, 390, 18, PALETTE.text, 'center');
  }

  drawWin(ctx, world, best) {
    ctx.fillStyle = 'rgba(10, 18, 12, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'DESA SELESAI DIJELAJAHI!', VIEW.width / 2, 220, 44, '#ffd94d', 'center', true);
    text(ctx, 'Semua 10 tugas selesai — paket terantar, barang ketemu,', VIEW.width / 2, 290, 19, PALETTE.text, 'center');
    text(ctx, 'warga terbantu. Terima kasih, Budi!', VIEW.width / 2, 318, 19, PALETTE.text, 'center');
    text(ctx, `Skor: ${world.score}  (bonus cepat +${world.winBonus})`, VIEW.width / 2, 380, 24, '#ffffff', 'center', true);
    text(ctx, `Waktu: ${Math.floor(world.elapsed / 60)} menit ${Math.floor(world.elapsed % 60)} detik`, VIEW.width / 2, 420, 18, PALETTE.text, 'center');
    if (best > 0) text(ctx, `Skor terbaik: ${best}`, VIEW.width / 2, 452, 16, PALETTE.accent, 'center', true);
    const blink = Math.sin(this.time * 3) > -0.2;
    if (blink) text(ctx, 'Tekan R untuk main lagi', VIEW.width / 2, 520, 22, '#ffffff', 'center', true);
  }
}
