# TUMBLEYARD — Sandbox Fisika

![Bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)
![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Ajahmantocou/tumbleyard-20261129/rank.svg)
![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Ajahmantocou/tumbleyard-20261129/reward.svg)

Entri untuk [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) di make.fun — game sandbox fisika 2D orisinal yang berjalan offline di desktop Chrome dari file statis, dimainkan dengan keyboard dan mouse.

## Cara bermain

Bangun struktur dan kendaraan dari balok, blok, roda, tali, bola, dan pemberat, lalu uji dengan fisika sungguhan: gravitasi, angin, dan keruntuhan. Balok yang terlalu regang akan patah (warnanya berubah kuning lalu merah sebelum putus), jadi perkuat sambungan sebelum menguji.

**Tantangan:**

- 🌉 **Jembatan** — jembatani jurang 320 px dan tahan peti 500 kg selama mungkin.
- 🗼 **Menara** — bangun menara setinggi mungkin melawan hembusan angin.
- 🚗 **Kendaraan** — rakit kendaraan beroda, nyalakan mesin (tahan `D`), melaju sejauh mungkin.
- 💥 **Runtuh** — robohkan menara batu dengan bola penghancur sebelum waktu habis.
- 🏖️ **Bebas** — tanpa batas, tanpa nilai, murni bermain.

**Kontrol:** `1–7` ganti alat, `M` ganti material (kayu/baja), `Spasi` uji/jeda, `S` gerak lambat, `W` angin, `U` urung, `R` ulangi, `D` gas, klik kanan hapus bagian. Saat simulasi jalan, seret titik mana pun dengan mouse.

## Cara menjalankan

```sh
node serve.ts
# buka http://localhost:8080
```

Tidak ada build step dan tidak ada network request: `game/index.html` + modul ES di `game/src/` saja.

## Screenshot

Empat gambar di `screenshots/` adalah render asli dari kode game ini (mode `?shot=` yang deterministik):

1. **Cover** — kendaraan melintasi jembatan rangka di atas jurang, bola menggelinding, toolbar terlihat.
2. **Runtuh** — menara kayu 51 m miring setelah dihantam bola penghancur.
3. **Bangun** — jembatan setengah jadi dengan garis bayangan balok berikutnya.
4. **Hasil** — jembatan menahan peti 500 kg, skor terlihat di panel.

## Cara kerja mesin fisika

Mesin verlet point-constraint yang ditulis dari nol (`game/src/physics.js`): titik bermassa dihubungkan pengikat jarak, diselesaikan berulang tiap langkah waktu tetap (1/60 dtk, dua sub-langkah), dengan tumbukan tanah, dinding, antar bola, dan titik-dengan-batang. Semua acak memakai generator seeded (`game/src/random.js`), jadi satu seed selalu menghasilkan simulasi yang sama. Screenshot diambil dari adegan deterministik (`?shot=cover|collapse|build|result`) yang membangun dunianya lewat API yang sama dengan pemain.

## Struktur source

| File | Tugas |
| --- | --- |
| `game/index.html`, `game/style.css` | Halaman + tampilan antarmuka |
| `game/src/config.js` | Konstanta dunia, material, tantangan |
| `game/src/random.js` | Pengacak deterministik |
| `game/src/physics.js` | Mesin fisika verlet |
| `game/src/parts.js` | Pabrik bagian (balok, blok, roda, tali, bola, pemberat) |
| `game/src/world.js` | Keadaan dunia, tantangan, skor |
| `game/src/challenges.js` | Deskripsi tantangan untuk antarmuka |
| `game/src/input.js` | Mouse + keyboard |
| `game/src/render.js` | Menggambar dunia ke kanvas |
| `game/src/audio.js` | Suara sintetis WebAudio |
| `game/src/shots.js` | Adegan deterministik untuk screenshot |
| `game/src/main.js` | Loop utama + wiring UI |
| `main.ts` | Program penyerahan: menyalin game + screenshot, menulis dossier |
| `vendor/makefun-game.ts` | Pustaka make.fun dari kit (tanpa diubah) |

Lisensi: MIT.
