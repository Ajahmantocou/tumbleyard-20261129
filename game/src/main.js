// TUMBLEYARD — titik masuk game: loop utama, antarmuka, dan mode screenshot.
// Mengikat dunia, masukan, gambar, dan suara menjadi satu game yang bisa
// dimainkan. Mode biasa: loop requestAnimationFrame dengan langkah tetap.
// Mode screenshot (?shot=cover|collapse|build|result): adegan dibangun,
// simulasi dimajukan sinkron sejumlah langkah tetap, lalu satu frame digambar
// — tanpa menunggu waktu nyata, jadi hasilnya deterministik.

import { CHALLENGES, WORLD } from './config.js';
import { createAudio } from './audio.js';
import { challengeHint, challengeList, scoreSummary } from './challenges.js';
import { createInput } from './input.js';
import { createRenderer, renderWorld } from './render.js';
import { runShotScene } from './shots.js';
import {
  addPartToWorld,
  createWorld,
  erasePartAt,
  resetWorld,
  setMessage,
  setupChallenge,
  startTest,
  stopTest,
  undoLastPart,
  updateWorld,
} from './world.js';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const audio = createAudio();
const world = createWorld(1);

const $ = (id) => document.getElementById(id);
const toolButtons = [...document.querySelectorAll('[data-tool]')];
const challengeButtons = [...document.querySelectorAll('[data-challenge]')];

function refreshToolbar(input) {
  for (const btn of toolButtons) {
    btn.classList.toggle('active', btn.dataset.tool === input.tool);
  }
  $('material-label').textContent = input.material === 'wood' ? 'Kayu' : 'Baja';
}

function refreshChallengeTabs() {
  for (const btn of challengeButtons) {
    btn.classList.toggle('active', btn.dataset.challenge === world.challengeId);
  }
  $('challenge-hint').textContent = challengeHint(world.challengeId);
  $('challenge-title').textContent = CHALLENGES[world.challengeId].label;
}

function refreshHud() {
  $('score-line').textContent = scoreSummary(world);
  $('mode-label').textContent = world.mode === 'play' ? 'SIMULASI JALAN' : 'MODE BANGUN';
  $('parts-count').textContent = `Bagian: ${world.parts.length}`;
  $('test-button').textContent = world.mode === 'play' ? '⏸ Jeda (Spasi)' : '▶ Uji (Spasi)';
}

const input = createInput(canvas, {
  onPlace(tool, x1, y1, x2, y2) {
    if (world.mode !== 'build') {
      setMessage(world, 'Jeda dulu untuk membangun (Spasi).');
      return;
    }
    const part = addPartToWorld(world, tool, x1, y1, x2 ?? x1, y2 ?? y1, input.material);
    if (part) audio.click();
  },
  onErase(x, y) {
    if (erasePartAt(world, x, y)) audio.click();
  },
  onGrabPoint(x, y) {
    if (world.mode !== 'play') return false;
    // Cari titik bebas terdekat untuk diseret saat simulasi jalan.
    let best = -1;
    let bestDist = 26;
    for (let i = 0; i < world.engine.points.length; i++) {
      const p = world.engine.points[i];
      if (p.invMass === 0 || p.x < -500) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) { bestDist = d; best = i; }
    }
    if (best >= 0) {
      this.grabbedPointIndex = best;
      return true;
    }
    return false;
  },
  onDragPoint(index, x, y) {
    const p = world.engine.points[index];
    p.x = x;
    p.y = y;
  },
  onToolChange(tool) {
    refreshToolbar(input);
    audio.click();
  },
  onMaterialChange() {
    refreshToolbar(input);
  },
  onTogglePlay() {
    if (world.mode === 'play') stopTest(world);
    else startTest(world);
    refreshHud();
    audio.click();
  },
  onReset() {
    resetWorld(world);
    refreshHud();
    setMessage(world, 'Dunia diulang — bangun lagi dari awal.');
  },
  onUndo() {
    if (undoLastPart(world)) {
      audio.click();
      refreshHud();
    }
  },
  onMotor(on) {
    world.motorOn = on;
  },
  onSlowMo() {
    world.slowMo = !world.slowMo;
    $('slowmo-button').classList.toggle('active', world.slowMo);
    setMessage(world, world.slowMo ? 'Gerak lambat aktif.' : 'Gerak lambat mati.');
  },
  onWind() {
    world.windOn = !world.windOn;
    $('wind-button').classList.toggle('active', world.windOn);
    setMessage(world, world.windOn ? 'Angin menyala.' : 'Angin dimatikan.');
  },
});

for (const btn of toolButtons) {
  btn.addEventListener('click', () => {
    input.tool = btn.dataset.tool;
    refreshToolbar(input);
    audio.click();
  });
}
$('material-button').addEventListener('click', () => {
  input.material = input.material === 'wood' ? 'steel' : 'wood';
  refreshToolbar(input);
  audio.click();
});
for (const btn of challengeButtons) {
  btn.addEventListener('click', () => {
    setupChallenge(world, btn.dataset.challenge);
    world.mode = 'build';
    refreshChallengeTabs();
    refreshHud();
    setMessage(world, `Tantangan: ${CHALLENGES[btn.dataset.challenge].label}. ${challengeHint(btn.dataset.challenge)}`, 5);
    audio.click();
  });
}
$('test-button').addEventListener('click', () => {
  if (world.mode === 'play') stopTest(world);
  else startTest(world);
  refreshHud();
  audio.click();
});
$('reset-button').addEventListener('click', () => {
  resetWorld(world);
  refreshHud();
  setMessage(world, 'Dunia diulang — bangun lagi dari awal.');
});
$('undo-button').addEventListener('click', () => {
  if (undoLastPart(world)) {
    audio.click();
    refreshHud();
  }
});
$('slowmo-button').addEventListener('click', () => {
  world.slowMo = !world.slowMo;
  $('slowmo-button').classList.toggle('active', world.slowMo);
});
$('wind-button').addEventListener('click', () => {
  world.windOn = !world.windOn;
  $('wind-button').classList.toggle('active', world.windOn);
});
$('sound-button').addEventListener('click', () => {
  audio.enabled = !audio.enabled;
  $('sound-button').classList.toggle('active', audio.enabled);
});
$('help-button').addEventListener('click', () => {
  $('help-panel').classList.toggle('hidden');
});

// Suara dari kejadian fisika (patah & benturan keras).
let lastBreakCount = 0;
function playWorldSounds() {
  if (world.brokenCount > lastBreakCount) {
    audio.crack(0.7);
    lastBreakCount = world.brokenCount;
  }
  for (const ev of world.engine.events) {
    if (ev.type === 'impact' && ev.strength > 0.5) audio.thud(ev.strength);
  }
}

// ---- mode screenshot: deterministik, sinkron, tanpa loop waktu nyata ----
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  const frames = runShotScene(world, input, shotName);
  if (frames >= 0) {
    refreshChallengeTabs();
    refreshHud();
    for (let i = 0; i < frames; i++) {
      updateWorld(world, WORLD.stepDt);
    }
    refreshHud(); // skor akhir (mis. peti bertahan) harus tampil di gambar
    renderWorld(renderer, world, input);
    document.title = `TUMBLEYARD — shot ${shotName}`;
    document.body.dataset.shotReady = 'true';
  } else {
    document.body.dataset.shotReady = 'error';
  }
} else {
  // ---- mode biasa: loop animasi ----
  refreshChallengeTabs();
  refreshToolbar(input);
  refreshHud();
  setMessage(world, 'Selamat datang di TUMBLEYARD! Pilih alat, tarik di kanvas, lalu tekan UJI.', 6);
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= WORLD.stepDt) {
      updateWorld(world, WORLD.stepDt);
      accumulator -= WORLD.stepDt;
    }
    playWorldSounds();
    renderWorld(renderer, world, input);
    refreshHud();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
