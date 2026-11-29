// TUMBLEYARD — menggambar dunia ke kanvas 2D.
// Semua visual digambar prosedural (gradien, garis, lingkaran): tanpa gambar
// luar, tanpa font luar. Material punya tekstur sendiri (serat kayu, garis
// baja, anyaman tali), pengikat berubah warna sesuai regangan (hijau →
// kuning → merah) supaya pemain melihat bagian mana yang hampir patah.

import { MATERIALS, WORLD } from './config.js';
import { makeRandom } from './random.js';

const skyTop = '#7ec8e8';
const skyBottom = '#dff3fb';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const clouds = [];
  const rng = makeRandom(20261129);
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: rng.range(0, WORLD.width),
      y: rng.range(40, 220),
      scale: rng.range(0.6, 1.5),
      speed: rng.range(4, 12),
    });
  }
  const hills = [];
  for (let i = 0; i < 5; i++) {
    hills.push({ x: i * 320 - 80, r: rng.range(180, 300), h: rng.range(40, 90) });
  }
  return { ctx, clouds, hills };
}

function drawSky(renderer, frame) {
  const { ctx } = renderer;
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(0.75, skyBottom);
  grad.addColorStop(1, '#f7e8c8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Matahari dengan sinar lembut.
  ctx.save();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1080, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ctx.beginPath();
  ctx.arc(1080, 110, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Awan melayang pelan (posisi dari nomor frame: deterministik).
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const cloud of renderer.clouds) {
    const x = ((cloud.x + frame * cloud.speed * 0.016) % (WORLD.width + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(x, cloud.y, 52 * cloud.scale, 20 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34 * cloud.scale, cloud.y + 6, 34 * cloud.scale, 15 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 36 * cloud.scale, cloud.y + 7, 30 * cloud.scale, 13 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bukit jauh.
  ctx.fillStyle = '#9dc08b';
  for (const hill of renderer.hills) {
    ctx.beginPath();
    ctx.ellipse(hill.x, WORLD.groundY, hill.r, hill.h, 0, Math.PI, 0);
    ctx.fill();
  }
}

function drawGround(renderer, world) {
  const { ctx } = renderer;
  const data = world.challengeData;
  const gap = world.challengeId === 'bridge' && data
    ? { left: data.gapLeft, right: data.gapRight }
    : null;
  // Tanah utama.
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
  // Lapisan rumput.
  ctx.fillStyle = '#5da244';
  ctx.fillRect(0, WORLD.groundY, WORLD.width, 14);
  ctx.fillStyle = '#4c8a38';
  for (let x = 0; x < WORLD.width; x += 26) {
    ctx.fillRect(x, WORLD.groundY + 14, 13, 5);
  }
  // Bintik tanah.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  const rng = makeRandom(7);
  for (let i = 0; i < 60; i++) {
    const x = rng.range(0, WORLD.width);
    const y = rng.range(WORLD.groundY + 22, WORLD.height - 6);
    ctx.beginPath();
    ctx.arc(x, y, rng.range(2, 5), 0, Math.PI * 2);
    ctx.fill();
  }
  if (gap) {
    // Jurang: tanah dihapus, dinding tebing digambar.
    ctx.fillStyle = skyBottom;
    ctx.fillRect(gap.left, WORLD.groundY, gap.right - gap.left, WORLD.height - WORLD.groundY);
    const grad = ctx.createLinearGradient(0, WORLD.groundY, 0, WORLD.height);
    grad.addColorStop(0, '#6e4525');
    grad.addColorStop(1, '#3d2716');
    ctx.fillStyle = grad;
    ctx.fillRect(gap.left, WORLD.groundY, 14, WORLD.height - WORLD.groundY);
    ctx.fillRect(gap.right - 14, WORLD.groundY, 14, WORLD.height - WORLD.groundY);
    // Air di dasar jurang.
    ctx.fillStyle = '#4d8fd1';
    ctx.fillRect(gap.left + 14, WORLD.height - 34, gap.right - gap.left - 28, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(gap.left + 30, WORLD.height - 26, 60, 3);
    ctx.fillRect(gap.left + 150, WORLD.height - 18, 80, 3);
    // Bendera garis finis di tebing kanan.
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gap.right + 26, WORLD.groundY);
    ctx.lineTo(gap.right + 26, WORLD.groundY - 64);
    ctx.stroke();
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.moveTo(gap.right + 26, WORLD.groundY - 64);
    ctx.lineTo(gap.right + 66, WORLD.groundY - 52);
    ctx.lineTo(gap.right + 26, WORLD.groundY - 40);
    ctx.closePath();
    ctx.fill();
  }
  // Garis start untuk tantangan kendaraan.
  if (world.challengeId === 'rover') {
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(120, WORLD.groundY - 46, 6, 46);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('START', 96, WORLD.groundY - 52);
    ctx.fillStyle = '#27ae60';
    ctx.fillRect(1180, WORLD.groundY - 46, 6, 46);
    ctx.fillText('FINIS', 1160, WORLD.groundY - 52);
  }
}

function strainColor(strain, breakStrain) {
  if (!Number.isFinite(breakStrain)) return null;
  const ratio = Math.min(1, strain / breakStrain);
  if (ratio < 0.45) return null;
  if (ratio < 0.75) return '#f1c40f';
  return '#e74c3c';
}

function drawParts(renderer, world) {
  const { ctx } = renderer;
  const { engine } = world;
  // Tali dan balok dulu (di belakang), lalu blok, bola, roda.
  for (const link of engine.links) {
    if (link.broken) continue;
    const pa = engine.points[link.a];
    const pb = engine.points[link.b];
    if (pa.x < -500 || pb.x < -500) continue;
    const mat = MATERIALS[link.material] ?? MATERIALS.wood;
    const warn = strainColor(link.strain, link.breakStrain);
    ctx.strokeStyle = warn ?? mat.color;
    ctx.lineWidth = link.material === 'rope' ? 3 : 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
    if (link.material === 'wood' || link.material === 'steel') {
      ctx.strokeStyle = mat.light;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y - 1.5);
      ctx.lineTo(pb.x, pb.y - 1.5);
      ctx.stroke();
    }
    // Paku di ujung balok.
    if (link.material !== 'rope') {
      ctx.fillStyle = mat.dark;
      ctx.beginPath(); ctx.arc(pa.x, pa.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(pb.x, pb.y, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Blok dan bola: digambar dari catatannya agar bentuknya utuh.
  for (const part of world.parts) {
    if (part.kind === 'block' || part.kind === 'weight') {
      const pts = part.points.map((i) => engine.points[i]);
      if (pts.some((p) => p.x < -500)) continue;
      const mat = MATERIALS[part.material];
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = mat.color;
      ctx.fill();
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Serat / retak dekoratif.
      ctx.strokeStyle = mat.light;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.stroke();
      if (part.kind === 'weight') {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const cx = (pts[0].x + pts[2].x) / 2;
        const cy = (pts[0].y + pts[2].y) / 2;
        ctx.fillText('500', cx, cy - 8);
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText('kg', cx, cy + 10);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }
    } else if (part.kind === 'ball') {
      const p = engine.points[part.points[0]];
      if (p.x < -500) continue;
      const mat = MATERIALS[part.material];
      const grad = ctx.createRadialGradient(p.x - 6, p.y - 7, 2, p.x, p.y, p.radius);
      grad.addColorStop(0, mat.light);
      grad.addColorStop(1, mat.dark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (part.kind === 'wheel') {
      const p = engine.points[part.points[0]];
      if (p.x < -500) continue;
      ctx.fillStyle = '#2c2c34';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8fa0b3';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      // Jari-jari berputar mengikuti gerakan (sudut dari posisi x).
      const angle = (p.x * 0.05) % (Math.PI * 2);
      ctx.strokeStyle = '#d7dee8';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const a = angle + (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * p.radius * 0.45, p.y + Math.sin(a) * p.radius * 0.45);
        ctx.lineTo(p.x + Math.cos(a) * (p.radius - 3), p.y + Math.sin(a) * (p.radius - 3));
        ctx.stroke();
      }
    }
  }
  // Jangkar tantangan.
  for (const a of world.anchors) {
    const p = engine.points[a];
    if (p.x < -500) continue;
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#935116';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Serpihan.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawGhost(renderer, world, input) {
  if (!input.dragging || world.mode !== 'build') return;
  const { ctx } = renderer;
  const { startX, startY, curX, curY, tool } = input;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  if (tool === 'beam' || tool === 'rope') {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(curX, curY);
    ctx.stroke();
  } else if (tool === 'block') {
    ctx.strokeRect(Math.min(startX, curX), Math.min(startY, curY), Math.abs(curX - startX), Math.abs(curY - startY));
    ctx.fillRect(Math.min(startX, curX), Math.min(startY, curY), Math.abs(curX - startX), Math.abs(curY - startY));
  }
  ctx.restore();
  // Panjang balok yang sedang ditarik.
  if (tool === 'beam' || tool === 'rope') {
    const len = Math.round(Math.hypot(curX - startX, curY - startY));
    ctx.fillStyle = '#222';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`${len} px`, (startX + curX) / 2 + 10, (startY + curY) / 2 - 8);
  }
}

function drawWindMeter(renderer, world) {
  const { ctx } = renderer;
  if (!world.windOn) return;
  const strength = world.windStrength / WORLD.windMax; // -1..1
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.roundRect(1080, 18, 180, 30, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#333';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('ANGIN', 1092, 38);
  const cx = 1160;
  const arrowLen = 34 * Math.abs(strength);
  ctx.strokeStyle = strength >= 0 ? '#2980b9' : '#c0392b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - (strength >= 0 ? 0 : arrowLen), 33);
  ctx.lineTo(cx + (strength >= 0 ? arrowLen : 0), 33);
  ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.beginPath();
  if (strength >= 0) {
    ctx.moveTo(cx + arrowLen + 6, 33);
    ctx.lineTo(cx + arrowLen - 2, 27);
    ctx.lineTo(cx + arrowLen - 2, 39);
  } else {
    ctx.moveTo(cx - arrowLen - 6, 33);
    ctx.lineTo(cx - arrowLen + 2, 27);
    ctx.lineTo(cx - arrowLen + 2, 39);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBanner(renderer, world) {
  const { ctx } = renderer;
  if (world.message && world.frame < world.messageUntil) {
    ctx.save();
    ctx.font = 'bold 17px sans-serif';
    const w = ctx.measureText(world.message).width + 36;
    ctx.fillStyle = 'rgba(20,30,45,0.85)';
    ctx.beginPath();
    ctx.roundRect((WORLD.width - w) / 2, 64, w, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, WORLD.width / 2, 89);
    ctx.restore();
  }
}

export function renderWorld(renderer, world, input) {
  const { ctx } = renderer;
  ctx.clearRect(0, 0, WORLD.width, WORLD.height);
  drawSky(renderer, world.frame);
  drawGround(renderer, world);
  drawParts(renderer, world);
  drawGhost(renderer, world, input);
  drawWindMeter(renderer, world);
  drawBanner(renderer, world);
}
