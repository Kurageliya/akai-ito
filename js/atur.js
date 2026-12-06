// Pengaturan di localStorage. Nama dan kota diingat buat sesi berikutnya,
// begitu juga pilihan terakhir di Beranda (mode, bentuk, template).
const KUNCI = 'akai-ito:atur';

export const BAWAAN = {
  hitung: 3, jedaAntarPose: 1.5, cermin: true, kamera: 'user', idePose: true, otomatis: true,
  namaKiri: '', namaKanan: '', kotaKiri: '', kotaKanan: '',
  mode: 'berdua', bentukSendiri: 'strip4', bentukBerdua: 'berdua6', template: '',
  cara: 'satu-hp', sisiSaya: 'kiri', // berdua: satu HP atau beda HP; di beda HP, kolom milik HP ini
  petunjukHias: false, // "Ketuk foto untuk mengulangnya" sudah pernah ditampilkan
};

export function muatAtur() {
  try {
    return { ...BAWAAN, ...JSON.parse(localStorage.getItem(KUNCI) || '{}') };
  } catch {
    return { ...BAWAAN };
  }
}

export function simpanAtur(atur) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(atur));
  } catch {
    // mode privat atau penyimpanan penuh: pengaturan hanya berlaku sampai halaman ditutup
  }
}
