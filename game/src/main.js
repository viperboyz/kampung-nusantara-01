// Kampung Nusantara: Jelajah Desa — loop utama, layar, dan mode screenshot.
// ?shot=map|pasar|ojek|airterjun&seed=N menggambar satu adegan tetap (untuk
// screenshot); tanpa parameter, game berjalan normal dari layar judul.

import { VIEW, STEP, BEST_KEY } from './config.js';
import { World, EVENT_PICKUP, EVENT_DELIVER, EVENT_TALK, EVENT_WIN, EVENT_MOUNT } from './world.js';
import { Renderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_WIN, SCREEN_MAP } from './render.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const audio = new AudioEngine();
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');
const shotMode = shotName !== null;

const world = new World(seed);
let screen = SCREEN_TITLE;
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY) || 0) || 0; } catch { best = 0; }

input.onFirstGesture = () => audio.ensure();

if (shotMode) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  renderer.overview = staged.overview;
  renderer.resize();
  renderer.updateCamera(world);
  // Beberapa frame supaya animasi (denyut penanda, garis rute) stabil.
  for (let i = 0; i < 30; i += 1) renderer.draw(world, screen, best);
  // Status untuk playtest headless.
  window.__game = { world, screen, shot: shotName };
} else {
  renderer.resize();
  window.addEventListener('resize', () => renderer.resize());

  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      tick(STEP);
    }
    renderer.updateCamera(world);
    renderer.draw(world, screen, best);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  function tick(dt) {
    audio.tick(dt, world.hour);
    if (screen === SCREEN_TITLE) {
      if (input.wasPressed('enter') || input.clickTarget) {
        input.clearClick();
        screen = SCREEN_PLAY;
        world.toast('Selamat pagi, Budi! Lihat panel tugas di kiri atas.');
      }
      return;
    }
    if (screen === SCREEN_WIN) {
      if (input.wasPressed('r')) {
        world.reset();
        screen = SCREEN_PLAY;
      }
      return;
    }
    if (input.wasPressed('p') || input.wasPressed('escape')) {
      screen = screen === SCREEN_PAUSE ? SCREEN_PLAY : SCREEN_PAUSE;
      input.endFrame();
      return;
    }
    if (screen === SCREEN_PAUSE) {
      if (input.wasPressed('r')) {
        world.reset();
        screen = SCREEN_PLAY;
      }
      return;
    }
    if (input.wasPressed('m')) {
      const muted = audio.toggleMute();
      world.toast(muted ? 'Suara dimatikan (M).' : 'Suara dinyalakan (M).');
    }
    if (input.wasPressed('r')) {
      world.reset();
      world.toast('Mulai dari awal lagi.');
      return;
    }

    // Klik di dunia -> titik tujuan jalan (klik di layar diubah ke koordinat dunia).
    let clickWorld = null;
    if (input.clickTarget) {
      const rect = canvas.getBoundingClientRect();
      const lx = input.clickTarget.x * VIEW.width;
      const ly = input.clickTarget.y * VIEW.height;
      clickWorld = { x: renderer.camera.x + lx, y: renderer.camera.y + ly };
      input.clearClick();
      void rect;
    }

    const events = world.step(dt, {
      move: input.moveVector(),
      run: input.running(),
      clickWorld,
      mount: input.wasPressed('e'),
      talk: input.wasPressed(' '),
      cycle: input.wasPressed('q'),
    });
    if (events & (EVENT_PICKUP | EVENT_DELIVER | EVENT_TALK | EVENT_WIN)) audio.chime();
    if (events & EVENT_MOUNT) {
      if (world.player.riding) audio.motorStart();
      else audio.motorStop();
    }
    if (screen === SCREEN_PLAY && world.win) {
      screen = SCREEN_WIN;
      audio.chime();
      if (world.score > best) {
        best = world.score;
        try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* abaikan */ }
      }
    }
    const active = world.activeQuest();
    statusEl.textContent = active
      ? `Tugas: ${active.text}. Skor ${world.score}. ${world.doneCount} dari ${world.totalQuests} selesai.`
      : `Semua tugas selesai. Skor ${world.score}.`;
  }

  window.__game = { world, get screen() { return screen; }, set screen(v) { screen = v; } };
  requestAnimationFrame(frame);
}
