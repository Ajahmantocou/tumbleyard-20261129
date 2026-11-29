// TUMBLEYARD — deskripsi tantangan untuk antarmuka.
// Modul kecil ini hanya merapikan data tantangan dari config.js menjadi teks
// yang ditampilkan di panel: daftar tantangan, petunjuk, dan ringkasan skor.

import { CHALLENGES, CHALLENGE_ORDER } from './config.js';

export function challengeList() {
  return CHALLENGE_ORDER.map((id) => CHALLENGES[id]);
}

export function challengeHint(challengeId) {
  return CHALLENGES[challengeId]?.hint ?? '';
}

export function challengeGoal(challengeId) {
  return CHALLENGES[challengeId]?.goal ?? '';
}

// Ringkasan satu baris untuk panel skor, berdasarkan keadaan dunia.
export function scoreSummary(world) {
  if (world.challengeId === 'free') {
    return `Bagian dibangun: ${world.builtCount} · Patah: ${world.brokenCount}`;
  }
  return world.scoreLabel || challengeGoal(world.challengeId);
}
