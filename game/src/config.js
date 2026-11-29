// TUMBLEYARD — konfigurasi dunia, material, dan tantangan.
// Satu tempat untuk semua angka yang bisa disetel: ukuran dunia, gravitasi,
// sifat tiap material, dan definisi tiap tantangan. Tidak ada logika simulasi
// di sini, hanya nilai-nilai yang dibaca modul lain.

export const WORLD = {
  width: 1280,
  height: 800,
  groundY: 700,
  gravity: 1500, // piksel per detik kuadrat
  windMax: 260, // dorongan angin maksimum (piksel per detik kuadrat)
  stepDt: 1 / 60, // langkah simulasi tetap: 60 langkah per detik
  solverPasses: 10, // berapa kali pengikat diperbaiki tiap langkah
  maxParts: 240, // batas bagian agar simulasi tetap ringan
  snap: 10, // kisi penempatan (piksel)
};

export const MATERIALS = {
  wood: {
    label: 'Kayu',
    density: 1.0,
    breakStrain: 0.22, // regangan putus: 22% dari panjang awal
    stiffness: 1.0,
    color: '#b07a3f',
    dark: '#7d5527',
    light: '#d9a55f',
  },
  steel: {
    label: 'Baja',
    density: 2.6,
    breakStrain: 0.3, // baja paling kuat: menahan regangan 30% sebelum putus
    stiffness: 1.0,
    color: '#5d6b7a',
    dark: '#39434f',
    light: '#8fa0b3',
  },
  rope: {
    label: 'Tali',
    density: 0.25,
    breakStrain: 0.35,
    stiffness: 0.9,
    color: '#c9a86a',
    dark: '#8f7440',
    light: '#e8cf96',
  },
  stone: {
    label: 'Batu',
    density: 3.4,
    breakStrain: 0.25, // batu berat dan cukup rapuh — cukup kuat untuk
    // menahan guncangan saat balok bertumpuk mereda (di bawah 0.20 piramida
    // tantangan Runtuh hancur sendiri sebelum bola menyentuhnya), tapi tetap
    // pecah saat dihantam keras; baja (0.30) tetap yang paling kuat.
    stiffness: 1.0,
    color: '#8a8d94',
    dark: '#5f6268',
    light: '#b9bcc2',
  },
};

export const PART_COSTS = {
  beam: 1,
  block: 2,
  wheel: 2,
  rope: 1,
  ball: 1,
  weight: 3,
};

export const CHALLENGES = {
  free: {
    id: 'free',
    label: 'Bebas',
    hint: 'Bangun apa saja. Tidak ada batas, tidak ada nilai — murni bermain.',
    goal: '',
  },
  bridge: {
    id: 'bridge',
    label: 'Jembatan',
    hint: 'Jembatani jurang selebar 320 piksel, lalu tekan UJI dan jatuhkan peti beban. Jembatan harus menahan peti selama mungkin.',
    goal: 'Tahan peti beban di atas jembatan',
  },
  tower: {
    id: 'tower',
    label: 'Menara',
    hint: 'Bangun menara setinggi mungkin dari garis tanah. Angin bertiup kencang — menara yang goyah akan runtuh.',
    goal: 'Capai ketinggian setinggi mungkin',
  },
  rover: {
    id: 'rover',
    label: 'Kendaraan',
    hint: 'Rakit kendaraan beroda, lalu tekan UJI dan nyalakan mesin (tahan D). Seberapa jauh kendaraanmu melaju?',
    goal: 'Melaju sejauh mungkin ke kanan',
  },
  wreck: {
    id: 'wreck',
    label: 'Runtuh',
    hint: 'Sebuah menara batu sudah berdiri. Ayunkan bola penghancur dan robohkan sebanyak mungkin bagiannya sebelum waktu habis.',
    goal: 'Robohkan menara batu',
  },
};

export const CHALLENGE_ORDER = ['free', 'bridge', 'tower', 'rover', 'wreck'];
