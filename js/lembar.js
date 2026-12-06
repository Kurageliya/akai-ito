// Lembar tanya di bawah layar, pengganti confirm(): judul, penjelasan, dan beberapa pilihan.
// Esc, ketuk di luar lembar, atau tombol Kembali HP (lewat app.js) = pilihan aman.
const dlg = document.getElementById('lembar');
let selesai = null;

/**
 * pilihan: [{ label, nilai, gaya: 'merah' | 'putih' | 'tautan' }]; aman: nilai kalau lembar ditutup tanpa memilih;
 * fokus: nilai pilihan yang difokuskan pertama (bawaan: pilihan pertama).
 * Hasil: Promise nilai pilihan.
 */
export function tanya({ judul, teks = '', pilihan, aman = null, fokus }) {
  if (selesai) tutupLembar(); // lembar lama dianggap batal
  document.getElementById('lembar-judul').textContent = judul;
  const p = document.getElementById('lembar-teks');
  p.textContent = teks;
  p.hidden = !teks;
  const wadah = document.getElementById('lembar-tombol');
  wadah.replaceChildren();
  let fokusEl = null;
  for (const x of pilihan) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = x.gaya === 'tautan' ? 'tautan' : x.gaya === 'putih' ? 'tombol putih' : 'tombol';
    b.textContent = x.label;
    b.addEventListener('click', () => tutupLembar(x.nilai));
    wadah.append(b);
    if (fokus === undefined ? !fokusEl : x.nilai === fokus) fokusEl = b;
  }
  fokusEl ||= wadah.firstElementChild;
  return new Promise(r => {
    selesai = { r, aman };
    dlg.showModal();
    fokusEl?.focus();
  });
}

export const lembarTerbuka = () => !!selesai;

/** Tutup lembar; tanpa nilai = pilihan aman. */
export function tutupLembar(...nilai) {
  if (!selesai) return;
  const { r, aman } = selesai;
  selesai = null;
  if (dlg.open) dlg.close();
  r(nilai.length ? nilai[0] : aman);
}

dlg.addEventListener('cancel', e => { e.preventDefault(); tutupLembar(); });
// ketuk di latar gelap (di luar isi lembar)
dlg.addEventListener('click', e => { if (e.target === dlg) tutupLembar(); });
