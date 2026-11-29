// TUMBLEYARD — masukan mouse dan keyboard.
// Menangani pemilihan alat di toolbar, tarik-untuk-membangun (balok, tali,
// blok), klik-untuk-meletakkan (roda, bola, pemberat), penghapus, serta
// pintasan keyboard. Semua koordinat diubah dari layar ke dunia lewat skala
// kanvas, dan dijepit ke kisi 10 piksel saat membangun.

import { WORLD } from './config.js';

export function createInput(canvas, callbacks) {
  const input = {
    tool: 'beam', // beam | block | wheel | rope | ball | weight | erase
    material: 'wood',
    dragging: false,
    startX: 0,
    startY: 0,
    curX: 0,
    curY: 0,
    grabbedPoint: -1, // titik yang sedang diseret saat simulasi jalan
    mouseDown: false,
    hoverX: 0,
    hoverY: 0,
  };

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * WORLD.width;
    const y = ((event.clientY - rect.top) / rect.height) * WORLD.height;
    return { x, y };
  }

  function snap(value) {
    return Math.round(value / WORLD.snap) * WORLD.snap;
  }

  canvas.addEventListener('mousedown', (event) => {
    const pos = toWorld(event);
    input.mouseDown = true;
    if (event.button === 2) {
      callbacks.onErase(pos.x, pos.y);
      return;
    }
    if (callbacks.onGrabPoint && callbacks.onGrabPoint(pos.x, pos.y)) {
      input.grabbedPoint = callbacks.grabbedPointIndex ?? -1;
      return;
    }
    input.dragging = true;
    input.startX = snap(pos.x);
    input.startY = snap(pos.y);
    input.curX = input.startX;
    input.curY = input.startY;
    if (input.tool === 'wheel' || input.tool === 'ball' || input.tool === 'weight') {
      callbacks.onPlace(input.tool, input.startX, input.startY);
      input.dragging = false;
    }
  });

  canvas.addEventListener('mousemove', (event) => {
    const pos = toWorld(event);
    input.hoverX = pos.x;
    input.hoverY = pos.y;
    if (input.grabbedPoint >= 0) {
      callbacks.onDragPoint(input.grabbedPoint, pos.x, pos.y);
      return;
    }
    if (input.dragging) {
      input.curX = snap(pos.x);
      input.curY = snap(pos.y);
    }
  });

  window.addEventListener('mouseup', () => {
    if (input.grabbedPoint >= 0) {
      callbacks.onReleasePoint?.(input.grabbedPoint);
      input.grabbedPoint = -1;
    }
    if (input.dragging) {
      const dx = input.curX - input.startX;
      const dy = input.curY - input.startY;
      const len = Math.hypot(dx, dy);
      if (input.tool === 'erase') {
        callbacks.onErase(input.startX, input.startY);
      } else if (input.tool === 'beam' || input.tool === 'rope') {
        if (len >= 20) callbacks.onPlace(input.tool, input.startX, input.startY, input.curX, input.curY);
      } else if (input.tool === 'block') {
        if (Math.abs(dx) >= 20 && Math.abs(dy) >= 20) {
          callbacks.onPlace('block', input.startX, input.startY, input.curX, input.curY);
        }
      }
    }
    input.dragging = false;
    input.mouseDown = false;
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const key = event.key.toLowerCase();
    const tools = { 1: 'beam', 2: 'block', 3: 'wheel', 4: 'rope', 5: 'ball', 6: 'weight', 7: 'erase' };
    if (tools[key]) {
      input.tool = tools[key];
      callbacks.onToolChange?.(input.tool);
    } else if (key === ' ') {
      event.preventDefault();
      callbacks.onTogglePlay?.();
    } else if (key === 'r') {
      callbacks.onReset?.();
    } else if (key === 'u' || (event.ctrlKey && key === 'z')) {
      event.preventDefault();
      callbacks.onUndo?.();
    } else if (key === 'd') {
      callbacks.onMotor?.(true);
    } else if (key === 's') {
      callbacks.onSlowMo?.();
    } else if (key === 'w') {
      callbacks.onWind?.();
    } else if (key === 'm') {
      input.material = input.material === 'wood' ? 'steel' : 'wood';
      callbacks.onMaterialChange?.(input.material);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key.toLowerCase() === 'd') callbacks.onMotor?.(false);
  });

  return input;
}
