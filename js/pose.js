// Ide pose. Sendiri: satu kalimat acak per foto ("Coba: ...").
// Berdua: selalu sepasang, instruksi kiri dan kanan dicerminkan supaya ketemu di benang merah.
// {pasangan} diganti nama orang di kolom satunya.

export const POSE_SENDIRI = [
  'tos ke arah kamera', 'pura-pura kaget', 'lirik ke kiri', 'pose ngantuk', 'senyum paling lebar',
  'gembungkan pipi', 'peace dua jari', 'tunjuk ke kamera', 'pura-pura mikir keras', 'kedip satu mata',
  'bikin hati pakai tangan', 'tutup muka, lalu intip', 'tangan di dagu', 'ketawa lepas',
];

export const POSE_BERDUA = [
  { id: 'hati', nama: 'Setengah hati',
    kiri: 'Bikin setengah hati dengan dua tangan, tempelkan ke benang merah di sebelah kanan.',
    kanan: 'Bikin setengah hati dengan dua tangan, tempelkan ke benang merah biar nyambung sama punya {pasangan}.' },
  { id: 'tos', nama: 'Tos',
    kiri: 'Angkat telapak tangan kanan ke benang merah, seperti mau tos.',
    kanan: 'Angkat telapak tangan kiri ke benang merah, tos sama {pasangan}.' },
  { id: 'sandar', nama: 'Saling sandar',
    kiri: 'Miringkan kepala ke kanan, seperti bersandar ke bahu {pasangan}.',
    kanan: 'Miringkan kepala ke kiri, seperti bersandar ke bahu {pasangan}.' },
  { id: 'tunjuk', nama: 'Saling tunjuk',
    kiri: 'Tunjuk ke kanan, ke arah {pasangan}.',
    kanan: 'Tunjuk ke kiri, ke arah {pasangan}.' },
  { id: 'cium', nama: 'Cium jarak jauh',
    kiri: 'Monyongkan bibir ke arah benang merah di kanan.',
    kanan: 'Monyongkan bibir ke arah benang merah di kiri.' },
  { id: 'bisik', nama: 'Bisik-bisik',
    kiri: 'Tangan di samping mulut, bisikkan sesuatu ke kanan.',
    kanan: 'Tangan di telinga, dengarkan bisikan {pasangan} dari kiri.' },
  { id: 'lempar', nama: 'Lempar hati',
    kiri: 'Lempar hati ke kanan, ke arah {pasangan}.',
    kanan: 'Tangkap hati yang dilempar {pasangan} dari kiri.' },
  { id: 'kaget', nama: 'Satu kaget, satu cuek', acak: true,
    kiri: 'Pasang muka paling kaget.',
    kanan: 'Pasang muka sok cuek, pura-pura tidak lihat {pasangan}.' },
];

function kocok(daftar) {
  const a = [...daftar];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Satu pose berpasangan per baris, diacak di awal sesi. */
export function acakPoseBerdua(jumlah) {
  return kocok(POSE_BERDUA).slice(0, jumlah).map(p => {
    // "Satu kaget, satu cuek": diacak siapa dapat yang mana
    if (p.acak && Math.random() < 0.5) return { ...p, kiri: p.kanan.replace(/,.*$/, '.'), kanan: p.kiri };
    return p;
  });
}

export function acakPoseSendiri(kecuali) {
  const pilihan = POSE_SENDIRI.filter(p => p !== kecuali);
  return pilihan[Math.floor(Math.random() * pilihan.length)];
}
