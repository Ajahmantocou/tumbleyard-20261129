// TUMBLEYARD — keadaan dunia: bagian yang dibangun, tantangan yang aktif,
// skor, serpihan, dan angin. Dunia memegang satu mesin fisika dan menerjemah
// aksi pemain (tambah/hapus bagian, uji, reset) menjadi perubahan di mesin.

import { CHALLENGES, MATERIALS, PART_COSTS, WORLD } from './config.js';
import { addLink, createEngine, pointSpeed, stepEngine } from './physics.js';
import { makeAnchor, makeBall, makeBeam, makeBlock, makeRope, makeWeight, makeWheel, removePart } from './parts.js';
import { makeRandom } from './random.js';

export function createWorld(seed = 1) {
  const rng = makeRandom(seed);
  const world = {
    seed,
    rng,
    engine: createEngine({ gravity: WORLD.gravity, groundY: WORLD.groundY, width: WORLD.width, height: WORLD.height }),
    parts: [],
    anchors: [],
    particles: [], // {x, y, vx, vy, life, color, size}
    mode: 'build', // 'build' (jeda, merancang) atau 'play' (simulasi jalan)
    slowMo: false,
    paused: false,
    challengeId: 'free',
    frame: 0,
    windTime: 0,
    windStrength: 0,
    windOn: true,
    testTime: 0, // detik sejak UJI ditekan
    score: 0,
    scoreLabel: '',
    scoreBest: 0,
    message: '',
    messageUntil: 0,
    motorOn: false,
    challengeData: null, // data khusus tantangan aktif (jurang, target, dll)
    builtCount: 0,
    brokenCount: 0,
    playStartedAt: 0,
  };
  setupChallenge(world, 'free');
  return world;
}

// ---- tantangan: menyiapkan arena tiap tantangan ----

function clearChallengeData(world) {
  const { engine } = world;
  for (const a of world.anchors) {
    const p = engine.points[a];
    p.pinned = true;
    p.invMass = 0;
    p.x = -1000;
    p.y = -1000;
  }
  world.anchors = [];
  world.challengeData = null;
}

export function setupChallenge(world, challengeId) {
  clearChallengeData(world);
  world.challengeId = challengeId;
  world.score = 0;
  world.scoreLabel = '';
  world.testTime = 0;
  world.brokenCount = 0;
  const { engine } = world;
  engine.groundAt = (x) => WORLD.groundY;
  if (challengeId === 'bridge') {
    // Dua tebing dengan jurang di tengah (x 480..800, tanah hilang di sana).
    // Di dalam jurang hanya ada air di dasar (y 766): yang jatuh ke sana
    // tenggelam dan tidak bisa kembali tanpa dibangun ulang.
    engine.groundAt = (x) => (x > 494 && x < 786 ? WORLD.height - 34 : WORLD.groundY);
    world.challengeData = {
      gapLeft: 480, gapRight: 800, deckY: WORLD.groundY,
      crateDropped: false, crateHeld: 0, cratePart: null,
    };
    // Jangkar di bibir jurang untuk mengikat ujung jembatan.
    world.anchors.push(makeAnchor(engine, 480, WORLD.groundY));
    world.anchors.push(makeAnchor(engine, 800, WORLD.groundY));
  } else if (challengeId === 'tower') {
    world.challengeData = { baseY: WORLD.groundY, bestHeight: 0 };
  } else if (challengeId === 'rover') {
    world.challengeData = { startX: 120, bestX: 120, finishX: 1180 };
  } else if (challengeId === 'wreck') {
    world.challengeData = { timeLeft: 45, targetTotal: 0, targetFallen: 0, ballPart: null };
    buildWreckTower(world);
  }
}

// Menara batu siap-roboh untuk tantangan Runtuh.
function buildWreckTower(world) {
  const { engine } = world;
  const baseX = 880;
  const baseY = WORLD.groundY;
  const rows = 5;
  let total = 0;
  for (let r = 0; r < rows; r++) {
    const count = rows - r;
    for (let i = 0; i < count; i++) {
      const x = baseX + (i - (count - 1) / 2) * 58;
      const y = baseY - 28 - r * 56;
      const block = makeBlock(engine, x, y, 54, 52, 'stone');
      world.parts.push(block);
      total++;
    }
  }
  world.challengeData.targetTotal = total;
  // Bola penghancur tergantung tali di kiri menara.
  const anchor = makeAnchor(engine, 620, 140);
  world.anchors.push(anchor);
  const ball = makeBall(engine, 620, 420, 30, 'stone');
  world.parts.push(ball);
  world.challengeData.ballPart = ball;
  const rope = makeRope(engine, 620, 140, 620, 392);
  world.parts.push(rope);
  // Sambungkan ujung tali ke jangkar dan ke bola.
  const ropePoints = rope.points;
  addLink(engine, anchor, ropePoints[0], { stiff: 1, breakStrain: Infinity, material: 'rope' });
  addLink(engine, ropePoints[ropePoints.length - 1], ball.points[0], { stiff: 1, breakStrain: Infinity, material: 'rope' });
}

// ---- aksi pemain ----

export function addPartToWorld(world, kind, x1, y1, x2, y2, material = 'wood') {
  if (world.parts.length >= WORLD.maxParts) {
    setMessage(world, 'Batas bagian tercapai — hapus sebagian dulu.');
    return null;
  }
  const { engine } = world;
  // Jangan biarkan bagian baru lahir menembus tanah: jepit ke permukaan.
  if (kind === 'wheel') y1 = Math.min(y1, engine.groundAt(x1) - 22);
  if (kind === 'ball') y1 = Math.min(y1, engine.groundAt(x1) - 16);
  if (kind === 'block') y2 = Math.min(y2, engine.groundAt((x1 + x2) / 2));
  let part = null;
  if (kind === 'beam') part = makeBeam(engine, x1, y1, x2, y2, material);
  else if (kind === 'block') part = makeBlock(engine, (x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1), Math.abs(y2 - y1), material);
  else if (kind === 'wheel') part = makeWheel(engine, x1, y1, 22);
  else if (kind === 'rope') part = makeRope(engine, x1, y1, x2, y2, 'rope');
  else if (kind === 'ball') part = makeBall(engine, x1, y1, 16, 'stone');
  else if (kind === 'weight') part = makeWeight(engine, x1, y1);
  if (!part) return null;
  // Las otomatis: titik baru yang jatuh tepat di atas titik lama menyatu
  // menjadi satu titik (sambungan kokoh, tanpa pengikat panjang-nol yang
  // bisa meledak). Baru sesudah itu jepit titik yang berdekatan.
  weldPartEnds(world, part);
  snapPartEnds(world, part);
  world.parts.push(part);
  world.builtCount++;
  return part;
}

// Ujung balok/tali yang jatuh dekat titik lain menyatu: diganti pengikat kaku
// ke titik terdekat itu, supaya struktur tersambung dan bisa menahan beban.
// Hanya untuk jarak 8..18 px: yang lebih dekat sudah dilas, bukan dijepit.
function snapPartEnds(world, part) {
  const { engine } = world;
  const SNAP_DIST = 18;
  for (const pi of part.points) {
    const p = engine.points[pi];
    let best = -1;
    let bestDist = SNAP_DIST;
    for (let i = 0; i < engine.points.length; i++) {
      if (i === pi || part.points.includes(i)) continue;
      const q = engine.points[i];
      if (q.x < -500) continue; // titik yang sudah dihapus
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d >= 8 && d < bestDist) { bestDist = d; best = i; }
    }
    if (best >= 0) {
      addLink(engine, pi, best, { stiff: 1, breakStrain: 0.5, material: part.material });
    }
  }
}

// Las: titik baru yang nyaris berhimpit dengan titik lama (< 3 px) diganti
// oleh titik lama itu di semua pengikat dan catatan bagian, lalu titik
// duplikatnya dipensiunkan. Sambungan balok yang berbagi ujung jadi satu
// sendi yang sama, seperti rangka sungguhan.
function weldPartEnds(world, part) {
  const { engine } = world;
  const WELD_DIST = 8;
  const original = [...part.points];
  for (let k = 0; k < original.length; k++) {
    const pi = original[k];
    const p = engine.points[pi];
    let best = -1;
    let bestDist = WELD_DIST;
    for (let i = 0; i < engine.points.length; i++) {
      if (i === pi || original.includes(i)) continue;
      const q = engine.points[i];
      if (q.x < -500) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bestDist) { bestDist = d; best = i; }
    }
    if (best < 0) continue;
    for (const link of engine.links) {
      if (link.a === pi) link.a = best;
      if (link.b === pi) link.b = best;
    }
    const at = part.points.indexOf(pi);
    if (at >= 0) part.points[at] = best;
    part.circles = part.circles.map((c) => (c === pi ? best : c));
    p.pinned = true;
    p.invMass = 0;
    p.x = -1000;
    p.y = -1000;
    p.ox = p.x;
    p.oy = p.y;
  }
}

export function erasePartAt(world, x, y) {
  let best = null;
  let bestDist = 30;
  for (const part of world.parts) {
    for (const pi of part.points) {
      const p = world.engine.points[pi];
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) { bestDist = d; best = part; }
    }
  }
  if (!best) return false;
  removePart(world.engine, best);
  world.parts = world.parts.filter((p) => p !== best);
  return true;
}

export function undoLastPart(world) {
  // Mundurkan bagian terakhir yang dibangun pemain (bukan bagian tantangan).
  for (let i = world.parts.length - 1; i >= 0; i--) {
    const part = world.parts[i];
    if (part.kind === 'weight' && world.challengeId === 'bridge' && world.challengeData?.cratePart === part) continue;
    removePart(world.engine, part);
    world.parts.splice(i, 1);
    return true;
  }
  return false;
}

export function resetWorld(world, keepChallenge = true) {
  const challengeId = world.challengeId;
  const seed = world.seed;
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  if (keepChallenge) setupChallenge(world, challengeId);
  world.mode = 'build';
}

export function startTest(world) {
  world.mode = 'play';
  world.testTime = 0;
  world.playStartedAt = world.frame;
  if (world.challengeId === 'bridge' && world.challengeData && !world.challengeData.crateDropped) {
    const crate = makeWeight(world.engine, 640, WORLD.groundY - 80);
    world.parts.push(crate);
    world.challengeData.cratePart = crate;
    world.challengeData.crateDropped = true;
    setMessage(world, 'Peti beban dijatuhkan! Tahan jembatanmu.');
  }
  if (world.challengeId === 'rover') {
    setMessage(world, 'Mesin menyala — tahan D untuk gas!');
  }
}

export function stopTest(world) {
  world.mode = 'build';
  world.motorOn = false;
}

export function setMessage(world, text, seconds = 3) {
  world.message = text;
  world.messageUntil = world.frame + Math.round(seconds * 60);
}

// ---- langkah simulasi ----

function updateWind(world, dt) {
  if (!world.windOn) { world.engine.wind = 0; world.windStrength = 0; return; }
  world.windTime += dt;
  // Angin berhembus bergelombang: tenang, lalu hembusan kencang, lalu reda.
  const gust = Math.sin(world.windTime * 0.5) * 0.5 + Math.sin(world.windTime * 1.7) * 0.5;
  const target = gust * WORLD.windMax;
  world.engine.wind += (target - world.engine.wind) * 0.02;
  world.windStrength = world.engine.wind;
}

function updateParticles(world, dt) {
  for (const pt of world.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 900 * dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
}

function spawnDebris(world, x, y, strength, color) {
  const count = Math.round(4 + strength * 10);
  for (let i = 0; i < count; i++) {
    const angle = world.rng.range(0, Math.PI * 2);
    const speed = world.rng.range(40, 160 + strength * 160);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: world.rng.range(0.4, 1.1),
      color,
      size: world.rng.range(2, 5),
    });
  }
}

function updateChallengeScore(world, dt) {
  const data = world.challengeData;
  if (!data) return;
  const { engine } = world;
  if (world.challengeId === 'bridge' && data.cratePart) {
    const crate = data.cratePart;
    const cx = engine.points[crate.points[0]].x;
    const cy = engine.points[crate.points[0]].y;
    const onBridge = cx > data.gapLeft - 40 && cx < data.gapRight + 40 && cy < WORLD.groundY + 30;
    if (onBridge && !crate.points.some((pi) => engine.points[pi].y > WORLD.groundY + 200)) {
      data.crateHeld += dt;
      world.score = Math.floor(data.crateHeld * 10) / 10;
      world.scoreLabel = `Peti bertahan ${world.score.toFixed(1)} dtk`;
      if (world.score > world.scoreBest) world.scoreBest = world.score;
    } else if (data.crateHeld > 0.5) {
      world.scoreLabel = `Jembatan runtuh setelah ${data.crateHeld.toFixed(1)} dtk — coba perkuat!`;
    }
  } else if (world.challengeId === 'tower') {
    let top = WORLD.groundY;
    for (const part of world.parts) {
      for (const pi of part.points) {
        const p = engine.points[pi];
        if (p.y < top && p.y > -200) top = p.y;
      }
    }
    const height = Math.max(0, Math.round((WORLD.groundY - top) / 10));
    data.bestHeight = Math.max(data.bestHeight, height);
    world.score = data.bestHeight;
    world.scoreLabel = `Tinggi menara: ${height} m (terbaik ${data.bestHeight} m)`;
  } else if (world.challengeId === 'rover') {
    let furthest = data.bestX;
    for (const part of world.parts) {
      if (part.kind !== 'wheel') continue;
      const p = engine.points[part.points[0]];
      furthest = Math.max(furthest, p.x);
    }
    data.bestX = Math.max(data.bestX, furthest);
    world.score = Math.max(0, Math.round((data.bestX - data.startX) / 10));
    world.scoreLabel = `Jarak tempuh: ${world.score} m (garis finis 106 m)`;
    if (data.bestX >= data.finishX) {
      world.scoreLabel = `FINIS! Kendaraan mencapai ${world.score} m`;
    }
  } else if (world.challengeId === 'wreck') {
    data.timeLeft -= dt;
    let fallen = 0;
    for (const part of world.parts) {
      if (part.material !== 'stone' || part.kind !== 'block') continue;
      const top = engine.points[part.points[0]];
      if (top.y > WORLD.groundY - 30 || Math.abs(top.x - 880) > 200) fallen++;
    }
    data.targetFallen = fallen;
    world.score = fallen;
    world.scoreLabel = `Bagian dirobohkan: ${fallen}/${data.targetTotal} — sisa ${Math.max(0, data.timeLeft).toFixed(0)} dtk`;
    if (data.timeLeft <= 0) {
      world.mode = 'build';
      setMessage(world, `Waktu habis! Kamu merobohkan ${fallen} dari ${data.targetTotal} bagian.`, 5);
    }
  }
}

export function updateWorld(world, dt) {
  if (world.mode !== 'play' || world.paused) return;
  const stepDt = world.slowMo ? dt * 0.35 : dt;
  // Dua sub-langkah per frame: titik yang jatuh cepat (mis. peti beban)
  // bergerak ~9 px per langkah penuh dan bisa menembus batang tipis dalam
  // satu langkah; dengan sub-langkah gerakannya ~4,5 px dan tumbukan
  // batang selalu menangkapnya.
  const sub = 2;
  const subDt = stepDt / sub;
  world.engine.events.length = 0;
  for (let i = 0; i < sub; i++) {
    updateWind(world, subDt);
    stepEngine(world.engine, subDt, WORLD.solverPasses);
    applyMotor(world, subDt);
  }
  world.frame++;
  world.testTime += stepDt;
  for (const ev of world.engine.events) {
    if (ev.type === 'break') {
      world.brokenCount++;
      spawnDebris(world, ev.x, ev.y, ev.strength, '#c9a86a');
    } else if (ev.type === 'impact' && ev.strength > 0.45) {
      spawnDebris(world, ev.x, ev.y, ev.strength * 0.5, '#b9bcc2');
    }
  }
  updateParticles(world, stepDt);
  updateChallengeScore(world, stepDt);
}

// Mesin kendaraan: roda yang menyentuh tanah diatur kecepatannya ke
// 200 px/dtk. Kecepatan diatur pada SELURUH komponen yang terhubung ke
// roda (as, sasis, kabin): mengatur roda saja menimbulkan torsi yang
// membuat sasis terangkat dan kendaraan terbalik.
function applyMotor(world, dt) {
  if (!world.motorOn) return;
  const targetVx = 200 * dt;
  const { engine } = world;
  const adjacency = new Map();
  for (const link of engine.links) {
    if (link.broken) continue;
    if (!adjacency.has(link.a)) adjacency.set(link.a, []);
    if (!adjacency.has(link.b)) adjacency.set(link.b, []);
    adjacency.get(link.a).push(link.b);
    adjacency.get(link.b).push(link.a);
  }
  const drive = new Set();
  for (const part of world.parts) {
    if (part.kind !== 'wheel') continue;
    const center = engine.points[part.points[0]];
    const groundBelow = engine.groundAt(center.x);
    if (center.y + center.radius < groundBelow - 2) continue;
    // Telusuri semua titik yang terhubung ke roda ini.
    const stack = [part.points[0]];
    while (stack.length > 0) {
      const pi = stack.pop();
      if (drive.has(pi)) continue;
      drive.add(pi);
      for (const nb of adjacency.get(pi) ?? []) stack.push(nb);
    }
  }
  for (const pi of drive) {
    const p = engine.points[pi];
    const vx = p.x - p.ox;
    if (vx < targetVx) p.ox = p.x - targetVx;
  }
}
