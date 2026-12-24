// Keyboard + mouse. WASD/panah untuk jalan, Shift lari, E naik/turun motor,
// Spasi bicara dengan warga, Q ganti tugas aktif, M suara, P/Esc jeda, R ulangi.
// Klik di dunia = berjalan ke titik itu (klik-di-minimap tidak dipakai).

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    /** Tombol yang baru ditekan sejak frame lalu (edge-triggered). */
    this.pressed = new Set();
    /** Titik dunia yang diklik terakhir, atau null. */
    this.clickTarget = null;
    this.canvas = canvas;
    this.onFirstGesture = null;
    this._gestured = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
      this._gesture();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('mousedown', (e) => {
      this._gesture();
      const rect = canvas.getBoundingClientRect();
      this.clickTarget = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
    });
  }

  _gesture() {
    if (!this._gestured) {
      this._gestured = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  /** Arah gerak dari tombol panah/WASD, dinormalisasi. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  running() {
    return this.keys.has('shift');
  }

  wasPressed(key) {
    return this.pressed.has(key.toLowerCase());
  }

  /** Dipanggil di akhir tiap frame: tombol edge-triggered hangus. */
  endFrame() {
    this.pressed.clear();
  }

  clearClick() {
    this.clickTarget = null;
  }
}
