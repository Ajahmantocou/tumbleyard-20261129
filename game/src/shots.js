// TUMBLEYARD — adegan deterministik untuk screenshot.
// Setiap adegan membangun dunianya lewat API yang sama dengan yang dipakai
// pemain (addPartToWorld), lalu memajukan simulasi sejumlah langkah tetap.
// Seed sama + langkah sama = gambar sama persis. Dipakai lewat ?shot=<nama>
// dan dipakai juga oleh skrip pengambilan screenshot.

import { WORLD } from './config.js';
import { addLink } from './physics.js';
import { addPartToWorld, setupChallenge, startTest } from './world.js';

// Jembatan rangka di atas jurang (dipakai adegan cover & result).
// Lantai berupa balok-balok kaku yang bersambung (bukan batang tunggal:
// batang tunggal melengkung di bawah beban), dengan rangka segitiga yang
// menggantung DI BAWAH lantai, di atas air jurang. Ujung lantai mengelas
// langsung ke jangkar di bibir jurang.
export function buildTrussBridge(world) {
  const deckTop = WORLD.groundY - 18; // permukaan lantai, sedikit di bawah tanah
  const deckBottom = WORLD.groundY - 4;
  const left = 480; // tepat di bibir jurang: ujung lantai mengelas ke jangkar
  const right = 800;
  const span = right - left;
  const segs = 8;
  const step = span / segs;
  // Lantai: balok kaku bersambung, sudutnya mengelas satu sama lain.
  // Pengikat lantai diperkuat: lantai jembatan yang sudah jadi tidak boleh
  // patah oleh beban yang memang dirancang untuk ditahannya.
  for (let i = 0; i < segs; i++) {
    const deckBlock = addPartToWorld(world, 'block', left + i * step, deckTop, left + (i + 1) * step, deckBottom, 'wood');
    for (const li of deckBlock.links) world.engine.links[li].breakStrain = 0.5;
  }
  // Rangka bawah segitiga dari BAJA (lebih kuat dari kayu) + sabuk bawah
  // yang menghubungkan puncak-puncak: rangka Warren yang kaku, bukan
  // segitiga lepas yang mudah menekuk di bawah beban.
  const lowY = deckBottom + 64; // puncak rangka di atas air (air di y 766)
  let prevApex = null;
  for (let i = 0; i < segs; i++) {
    const x0 = left + i * step;
    const x1 = left + (i + 1) * step;
    const xm = (x0 + x1) / 2;
    addPartToWorld(world, 'beam', x0, deckBottom, xm, lowY, 'steel');
    addPartToWorld(world, 'beam', xm, lowY, x1, deckBottom, 'steel');
    if (prevApex) {
      addPartToWorld(world, 'beam', prevApex, lowY, xm, lowY, 'steel');
    }
    prevApex = xm;
  }
  // Pilar tengah: dua balok batu dari lantai jembatan sampai dasar air.
  // Pilar membagi bentang 320 px menjadi dua 160 px — jauh lebih kuat,
  // dan terlihat seperti penyangga jembatan sungguhan di sungai.
  const pierX = 620;
  addPartToWorld(world, 'block', pierX, deckBottom, pierX + 40, deckBottom + 35, 'steel');
  addPartToWorld(world, 'block', pierX, deckBottom + 35, pierX + 40, WORLD.height - 34, 'steel');
}

// Kendaraan: sasis berupa blok kaku + dua roda yang dipasangi as segitiga
// ke sudut bawah sasis, supaya tidak terbalik saat melaju.
export function buildRover(world, x, y) {
  // y = tinggi lantai roda (pusat roda 22 px di bawahnya).
  const chassis = addPartToWorld(world, 'block', x, y - 40, x + 110, y, 'wood');
  const wheelA = addPartToWorld(world, 'wheel', x + 20, y + 22, 0, 0, 'steel');
  const wheelB = addPartToWorld(world, 'wheel', x + 90, y + 22, 0, 0, 'steel');
  const { engine } = world;
  // As roda: hub diikat ke KEDUA sudut bawah sasis (segitiga kaku).
  const bl = chassis.points[3]; // sudut kiri bawah blok
  const br = chassis.points[2]; // sudut kanan bawah blok
  addLink(engine, wheelA.points[1], bl, { stiff: 1, breakStrain: Infinity, material: 'steel' });
  addLink(engine, wheelA.points[1], br, { stiff: 1, breakStrain: Infinity, material: 'steel' });
  addLink(engine, wheelB.points[1], bl, { stiff: 1, breakStrain: Infinity, material: 'steel' });
  addLink(engine, wheelB.points[1], br, { stiff: 1, breakStrain: Infinity, material: 'steel' });
  // Kabin kecil di atas sasis, diikat mendatar ke sudut atas sasis supaya
  // tidak melorot atau jatuh menembus sasis saat kendaraan bergerak.
  const cabin = addPartToWorld(world, 'block', x + 35, y - 74, x + 75, y - 40, 'wood');
  addLink(engine, cabin.points[3], chassis.points[0], { stiff: 1, breakStrain: Infinity, material: 'steel' });
  addLink(engine, cabin.points[2], chassis.points[1], { stiff: 1, breakStrain: Infinity, material: 'steel' });
  return { chassis, wheelA, wheelB };
}

// Menara tinggi dari balok bersusun (dipakai adegan collapse).
export function buildTallTower(world, baseX) {
  const baseY = WORLD.groundY;
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    const w = 150 - r * 8;
    const y = baseY - 26 - r * 52;
    addPartToWorld(world, 'block', baseX - w / 2, y - 24, baseX + w / 2, y + 24, 'wood');
    if (r % 2 === 0) {
      addPartToWorld(world, 'beam', baseX - w / 2, y - 24, baseX + w / 2, y - 24, 'wood');
    }
  }
  // Bola di puncak menara.
  addPartToWorld(world, 'ball', baseX, baseY - rows * 52 - 40, 0, 0, 'stone');
}

export const SHOT_SCENES = {
  // Cover: jembatan rangka + kendaraan melaju + bola menggelinding.
  // 60 frame: kendaraan sudah di tengah jembatan, bukan di tepinya.
  cover: { frames: 60, build(world) {
    setupChallenge(world, 'bridge');
    buildTrussBridge(world);
    buildRover(world, 300, WORLD.groundY - 48);
    addPartToWorld(world, 'ball', 180, 300, 0, 0, 'stone');
    addPartToWorld(world, 'ball', 240, 200, 0, 0, 'stone');
    addPartToWorld(world, 'ball', 1050, 260, 0, 0, 'stone');
    addPartToWorld(world, 'beam', 950, 560, 1120, 470, 'wood');
    world.mode = 'play';
    world.motorOn = true;
  } },
  // Runtuh: piramida batu tantangan Runtuh, tertangkap saat ambruk.
  // Riwayat: menara kayu terlalu stabil (bola menghantam alas tapi menara
  // tetap berdiri); piramida batu tantangan Runtuh adalah struktur yang
  // memang dirancang untuk roboh — balok-baloknya bertumpuk lepas dan
  // berjatuhan begitu simulasi berjalan, lengkap dengan serpihan dan bola
  // gantung tantangan. Perbaikan pendukung di config.js: breakStrain batu
  // 0.12 → 0.25, karena di 0.12 balok hancur sendiri sebelum sempat
  // berjatuhan (pengikat dalam balok putus saat tumpukan mereda) dan
  // tergambar sebagai segitiga raksasa; di 0.25 balok tetap utuh dan
  // berjatuhan sebagai balok. Adegan memakai 60 frame simulasi.
  collapse: { frames: 60, build(world) {
    setupChallenge(world, 'wreck');
    world.mode = 'play';
    world.windOn = true;
  } },
  // Bangun: jembatan setengah jadi + garis bayangan balok berikutnya.
  // Lantai 4 balok + rangka segitiga baja utuh di bawahnya, supaya adegan
  // terbaca sebagai "konstruksi yang sedang dikerjakan", bukan kanvas kosong.
  build: { frames: 0, build(world, input) {
    setupChallenge(world, 'bridge');
    const deckTop = WORLD.groundY - 18;
    const deckBottom = WORLD.groundY - 4;
    for (let i = 0; i < 4; i++) {
      addPartToWorld(world, 'block', 480 + i * 40, deckTop, 480 + (i + 1) * 40, deckBottom, 'wood');
    }
    // Rangka Warren di bawah lantai: dua segitiga baja yang sudah terpasang.
    addPartToWorld(world, 'beam', 480, deckBottom, 520, deckBottom + 64, 'steel');
    addPartToWorld(world, 'beam', 520, deckBottom + 64, 560, deckBottom, 'steel');
    addPartToWorld(world, 'beam', 560, deckBottom, 600, deckBottom + 64, 'steel');
    addPartToWorld(world, 'beam', 600, deckBottom + 64, 640, deckBottom, 'steel');
    world.mode = 'build';
    if (input) {
      input.tool = 'beam';
      input.dragging = true;
      input.startX = 640;
      input.startY = deckBottom;
      input.curX = 680;
      input.curY = deckBottom + 64;
    }
  } },
  // Hasil: jembatan menahan peti 500 kg, skor terlihat.
  result: { frames: 120, build(world) {
    setupChallenge(world, 'bridge');
    buildTrussBridge(world);
    world.mode = 'play';
    startTest(world); // menjatuhkan peti beban ke tengah jembatan
    world.motorOn = false;
    world.windOn = false; // tanpa angin: peti tidak bergeser dan jembatan diuji murni menahan beban
  } },
};

// Menjalankan satu adegan: membangun lalu memajukan simulasi langkah tetap.
export function runShotScene(world, input, name) {
  const scene = SHOT_SCENES[name];
  if (!scene) return -1;
  scene.build(world, input);
  return scene.frames;
}
