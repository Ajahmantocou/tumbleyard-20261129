// TUMBLEYARD — pengacak deterministik (mulberry32).
// Semua keacakan di game memakai generator ini dengan seed yang jelas, supaya
// satu seed selalu menghasilkan dunia dan adegan yang sama persis. Tidak ada
// Math.random di jalur simulasi maupun di adegan screenshot.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return {
    next() {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
  };
}
