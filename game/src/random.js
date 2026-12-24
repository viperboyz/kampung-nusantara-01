// RNG ber-seed (mulberry32) supaya dunia dan penempatan pohon selalu sama
// untuk seed yang sama — screenshot bisa diulang persis.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Acak bilangan bulat dalam [min, max] dari fungsi rand. */
export function randInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Acak satu elemen dari array. */
export function pick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)];
}
