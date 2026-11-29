// TUMBLEYARD — mesin fisika 2D verlet (ditulis dari nol).
// Modelnya: titik-titik bermassa yang dihubungkan pengikat jarak (constraint).
// Tiap langkah: integrasi verlet (posisi baru dari posisi lama + percepatan),
// lalu pengikat diperbaiki berulang kali sampai bentuknya stabil, lalu
// tumbukan dengan tanah, dinding, dan antar bola. Pengikat yang regangannya
// melewati batas material akan putus dan memicu serpihan.
//
// Semua angka di sini deterministik: langkah waktu tetap, tidak ada
// Math.random, tidak ada Date.now. Seed yang sama + aksi yang sama = hasil sama.

export function createEngine(options = {}) {
  return {
    gravity: options.gravity ?? 1500,
    wind: 0, // percepatan angin saat ini (px/s^2), positif = ke kanan
    points: [], // {x, y, ox, oy, invMass, radius, pinned, group}
    links: [], // {a, b, rest, stiff, breakStrain, material, strain, broken}
    circles: [], // indeks titik yang berbentuk bola: {point, radius}
    groundY: options.groundY ?? 700,
    // Fungsi tanah: mengembalikan ketinggian tanah pada posisi x, atau
    // Infinity bila tidak ada tanah (jurang). Dunia boleh menggantinya,
    // mis. tantangan Jembatan yang tanahnya terputus di tengah.
    groundAt: options.groundAt ?? ((x) => options.groundY ?? 700),
    width: options.width ?? 1280,
    height: options.height ?? 800,
    events: [], // kejadian langkah ini: {type:'break'|'impact', x, y, strength}
  };
}

export function addPoint(engine, x, y, opts = {}) {
  const mass = opts.mass ?? 1;
  const point = {
    x, y,
    ox: x, oy: y,
    invMass: opts.pinned ? 0 : 1 / mass,
    radius: opts.radius ?? 3,
    pinned: !!opts.pinned,
    group: opts.group ?? 0,
  };
  engine.points.push(point);
  return engine.points.length - 1;
}

export function addLink(engine, a, b, opts = {}) {
  if (a === b) return -1; // pengikat dari titik ke dirinya sendiri tidak ada gunanya
  const pa = engine.points[a];
  const pb = engine.points[b];
  const dx = pb.x - pa.x;
  const dy = pb.y - pa.y;
  const link = {
    a, b,
    rest: Math.hypot(dx, dy) || 0.001,
    stiff: opts.stiff ?? 1,
    breakStrain: opts.breakStrain ?? Infinity,
    material: opts.material ?? 'wood',
    strain: 0,
    broken: false,
  };
  engine.links.push(link);
  return engine.links.length - 1;
}

export function addCircle(engine, pointIndex, radius) {
  engine.circles.push({ point: pointIndex, radius });
  engine.points[pointIndex].radius = radius;
  return engine.circles.length - 1;
}

function integrate(engine, dt) {
  const g = engine.gravity;
  const wind = engine.wind;
  for (const p of engine.points) {
    if (p.invMass === 0) continue;
    const vx = (p.x - p.ox) * 0.995;
    const vy = (p.y - p.oy) * 0.995;
    p.ox = p.x;
    p.oy = p.y;
    p.x += vx + wind * dt * dt;
    p.y += vy + g * dt * dt;
  }
}

function solveLinks(engine, passes) {
  for (let pass = 0; pass < passes; pass++) {
    for (const link of engine.links) {
      if (link.broken) continue;
      const pa = engine.points[link.a];
      const pb = engine.points[link.b];
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - link.rest) / dist;
      const wSum = pa.invMass + pb.invMass;
      if (wSum === 0) continue;
      const k = link.stiff * 0.5;
      const ax = dx * diff * k * (pa.invMass / wSum);
      const ay = dy * diff * k * (pa.invMass / wSum);
      const bx = dx * diff * k * (pb.invMass / wSum);
      const by = dy * diff * k * (pb.invMass / wSum);
      pa.x += ax;
      pa.y += ay;
      pb.x -= bx;
      pb.y -= by;
    }
  }
}

function collide(engine) {
  const { width, height } = engine;
  for (const p of engine.points) {
    if (p.invMass === 0) continue;
    const groundY = engine.groundAt(p.x);
    if (Number.isFinite(groundY) && p.y + p.radius > groundY) {
      const impact = p.y - p.oy;
      if (impact > 6) engine.events.push({ type: 'impact', x: p.x, y: groundY, strength: Math.min(1, impact / 24) });
      p.y = groundY - p.radius;
      p.oy = p.y; // redam kecepatan vertikal: titik yang menabrak tanah tidak memantul liar
    }
    if (p.y - p.radius < 0) p.y = p.radius;
    if (p.x - p.radius < 0) p.x = p.radius;
    if (p.x + p.radius > width) p.x = width - p.radius;
    if (p.y > height + 400) {
      // Titik yang jatuh jauh ke bawah: kembalikan ke atas tanah terdekat.
      const gy = Number.isFinite(groundY) ? groundY : engine.groundY;
      p.y = gy - p.radius - 10;
      p.oy = p.y;
      p.x = Math.max(40, Math.min(width - 40, p.x));
    }
  }
  // Bola melawan bola.
  for (let i = 0; i < engine.circles.length; i++) {
    for (let j = i + 1; j < engine.circles.length; j++) {
      const ca = engine.circles[i];
      const cb = engine.circles[j];
      const pa = engine.points[ca.point];
      const pb = engine.points[cb.point];
      const dx = pb.x - pa.x;
      const dy = pb.y - pa.y;
      const dist = Math.hypot(dx, dy);
      const min = ca.radius + cb.radius;
      if (dist > 0.001 && dist < min) {
        const push = (min - dist) / dist;
        const wSum = pa.invMass + pb.invMass;
        if (wSum === 0) continue;
        pa.x -= dx * push * 0.5 * (pa.invMass / wSum) * 2;
        pa.y -= dy * push * 0.5 * (pa.invMass / wSum) * 2;
        pb.x += dx * push * 0.5 * (pb.invMass / wSum) * 2;
        pb.y += dy * push * 0.5 * (pb.invMass / wSum) * 2;
      }
    }
  }
}

// Tumbukan titik dengan batang: titik yang menembus sebuah pengikat (balok)
// didorong keluar tegak lurus batang, dengan kecepatan dipertahankan supaya
// bisa menggelinding di atasnya. Tali dilewati: tali tidak menahan beban.
// Titik yang tersambung ke batang itu (langsung, atau lewat satu titik
// perantara seperti hub roda) tidak ditumbukkan: sambungan itu sendiri yang
// mengatur jaraknya, dan tumbukan di sana hanya akan memompa energi.
function collideSegments(engine) {
  const pts = engine.points;
  // Tetangga sampai dua langkah lewat pengikat yang masih utuh.
  const near = pts.map(() => new Set());
  for (const link of engine.links) {
    if (link.broken) continue;
    near[link.a].add(link.b);
    near[link.b].add(link.a);
  }
  const near2 = pts.map((_, i) => {
    const set = new Set([i, ...near[i]]);
    for (const n of near[i]) for (const m of near[n]) set.add(m);
    return set;
  });
  for (const link of engine.links) {
    if (link.broken || link.material === 'rope') continue;
    const a = pts[link.a];
    const b = pts[link.b];
    if (a.x < -500 || b.x < -500) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    if (len2 < 0.01) continue;
    const halfW = 5;
    for (let pi = 0; pi < pts.length; pi++) {
      const pt = pts[pi];
      if (pt.invMass === 0 || pt.x < -500) continue;
      if (near2[pi].has(link.a) || near2[pi].has(link.b)) continue;
      let t = ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = a.x + dx * t;
      const cy = a.y + dy * t;
      const ox = pt.x - cx;
      const oy = pt.y - cy;
      const dist = Math.hypot(ox, oy);
      const minDist = pt.radius + halfW;
      if (dist < minDist && dist > 0.001) {
        const push = (minDist - dist) / dist;
        const px = ox * push;
        const py = oy * push;
        pt.x += px;
        pt.y += py;
        pt.ox += px;
        pt.oy += py;
      } else if (dist <= 0.001) {
        pt.y -= minDist;
        pt.oy -= minDist;
      }
    }
  }
}

function checkBreaks(engine) {
  for (const link of engine.links) {
    if (link.broken || !Number.isFinite(link.breakStrain)) continue;
    const pa = engine.points[link.a];
    const pb = engine.points[link.b];
    const dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    const strain = Math.abs(dist - link.rest) / link.rest;
    link.strain = strain;
    if (strain > link.breakStrain) {
      link.broken = true;
      engine.events.push({
        type: 'break',
        x: (pa.x + pb.x) / 2,
        y: (pa.y + pb.y) / 2,
        strength: Math.min(1, strain * 2),
      });
    }
  }
}

export function stepEngine(engine, dt, passes = 10) {
  // Kejadian diakumulasi pemanggil (updateWorld membersihkannya sekali per
  // frame), supaya sub-langkah tidak saling menimpa catatannya.
  integrate(engine, dt);
  // Pengikat dan tumbukan diselesaikan bergantian dalam satu putaran:
  // menyelesaikan pengikat sesudah tumbukan saja akan menarik titik kembali
  // menembus tanah, dan sebaliknya tumbukan sesudah pengikat akan meregangkan
  // pengikat. Putaran gabungan ini menjaga keduanya tetap konsisten.
  for (let i = 0; i < passes; i++) {
    solveLinks(engine, 1);
    collide(engine);
    collideSegments(engine);
  }
  solveLinks(engine, 3);
  checkBreaks(engine);
}

// Kecepatan sesaat sebuah titik (piksel per detik), untuk skor dan efek.
export function pointSpeed(point, dt) {
  const dx = point.x - point.ox;
  const dy = point.y - point.oy;
  return Math.hypot(dx, dy) / dt;
}
