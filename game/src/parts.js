// TUMBLEYARD — pabrik bagian (parts) yang bisa dibangun pemain.
// Setiap bagian adalah sekelompok titik + pengikat di mesin fisika, dibungkus
// dalam satu catatan bagian agar bisa dihapus, dihitung, dan di-undo sebagai
// satu kesatuan. Semua ukuran dalam piksel; massa mengikuti material.

import { MATERIALS } from './config.js';
import { addCircle, addLink, addPoint } from './physics.js';

let nextPartId = 1;

function newPart(kind, material, points, links, extra = {}) {
  return {
    id: nextPartId++,
    kind,
    material,
    points,
    links,
    circles: extra.circles ?? [],
    label: extra.label ?? kind,
  };
}

// Balok lurus antara dua titik. Panjang bebas, mengikuti tarikan mouse.
export function makeBeam(engine, x1, y1, x2, y2, material = 'wood') {
  const mat = MATERIALS[material];
  const len = Math.hypot(x2 - x1, y2 - y1);
  const mass = Math.max(0.6, (len / 60) * mat.density);
  const a = addPoint(engine, x1, y1, { mass: mass / 2 });
  const b = addPoint(engine, x2, y2, { mass: mass / 2 });
  const link = addLink(engine, a, b, {
    stiff: mat.stiffness,
    breakStrain: mat.breakStrain,
    material,
  });
  return newPart('beam', material, [a, b], [link]);
}

// Balok persegi: empat titik sudut + pengikat sisi dan diagonal agar kaku.
export function makeBlock(engine, cx, cy, w, h, material = 'wood') {
  const mat = MATERIALS[material];
  const hw = w / 2;
  const hh = h / 2;
  const mass = (w * h) / 1600 * mat.density;
  const corners = [
    addPoint(engine, cx - hw, cy - hh, { mass: mass / 4 }),
    addPoint(engine, cx + hw, cy - hh, { mass: mass / 4 }),
    addPoint(engine, cx + hw, cy + hh, { mass: mass / 4 }),
    addPoint(engine, cx - hw, cy + hh, { mass: mass / 4 }),
  ];
  const links = [];
  const edge = (i, j) => links.push(addLink(engine, corners[i], corners[j], {
    stiff: mat.stiffness, breakStrain: mat.breakStrain, material,
  }));
  edge(0, 1); edge(1, 2); edge(2, 3); edge(3, 0);
  edge(0, 2); edge(1, 3);
  return newPart('block', material, corners, links);
}

// Roda: satu titik pusat berbentuk bola + titik poros untuk dipasangi as.
export function makeWheel(engine, x, y, radius = 22) {
  const center = addPoint(engine, x, y, { mass: 1.6, radius });
  addCircle(engine, center, radius);
  const hub = addPoint(engine, x, y, { mass: 0.4, radius: 4 });
  const link = addLink(engine, center, hub, { stiff: 1, breakStrain: Infinity, material: 'steel' });
  return newPart('wheel', 'steel', [center, hub], [link], { circles: [center] });
}

// Tali: rantai titik-titik kecil yang lentur, bisa putus bila ditarik keras.
export function makeRope(engine, x1, y1, x2, y2, material = 'rope') {
  const mat = MATERIALS[material];
  const len = Math.hypot(x2 - x1, y2 - y1);
  const segments = Math.max(2, Math.min(12, Math.round(len / 26)));
  const points = [];
  const links = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    points.push(addPoint(engine, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { mass: 0.22, radius: 2 }));
  }
  for (let i = 0; i < segments; i++) {
    links.push(addLink(engine, points[i], points[i + 1], {
      stiff: mat.stiffness, breakStrain: mat.breakStrain, material,
    }));
  }
  return newPart('rope', material, points, links);
}

// Bola bebas: menggelinding, memantul, dan menabrak.
export function makeBall(engine, x, y, radius = 16, material = 'stone') {
  const mat = MATERIALS[material];
  const point = addPoint(engine, x, y, { mass: (radius / 16) * mat.density, radius });
  addCircle(engine, point, radius);
  return newPart('ball', material, [point], [], { circles: [point] });
}

// Peti pemberat: balok batu untuk menguji jembatan (40x40, cukup berat
// untuk menguji tanpa meruntuhkan jembatan yang dibangun dengan benar).
// Pengikatnya dibuat sangat kuat: yang diuji adalah jembatannya, bukan
// petinya — peti yang hancur sendiri saat mendarat akan merusak tantangan.
export function makeWeight(engine, x, y) {
  const part = makeBlock(engine, x, y, 40, 40, 'stone');
  part.kind = 'weight';
  part.label = 'weight';
  for (const li of part.links) engine.links[li].breakStrain = 0.3;
  return part;
}

// Menghapus satu bagian dari mesin: titik dan pengikatnya ditandai.
// (Mesin menyimpan array; penghapusan dilakukan dengan menandai titik
// sebagai terpaku di luar layar dan pengikatnya putus, agar indeks stabil.)
export function removePart(engine, part) {
  for (const linkIndex of part.links) {
    engine.links[linkIndex].broken = true;
  }
  for (const pointIndex of part.points) {
    const p = engine.points[pointIndex];
    p.pinned = true;
    p.invMass = 0;
    p.x = -1000;
    p.y = -1000;
    p.ox = p.x;
    p.oy = p.y;
  }
  engine.circles = engine.circles.filter((c) => !part.circles.includes(c.point));
}

// Titik jangkar statis: untuk mengikat ujung tali atau balok ke dunia.
export function makeAnchor(engine, x, y) {
  return addPoint(engine, x, y, { pinned: true, radius: 4 });
}
