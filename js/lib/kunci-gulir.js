// Mengunci guliran halaman di belakang laci Menu. overflow:hidden saja masih ditembus Safari iOS, jadi body dipaku di tempatnya
// (position:fixed, gaya .gulir-terkunci di css/app.css) lalu dikembalikan ke posisi semula saat laci ditutup.
import { pantauMedia } from './lawas.js?v=20261231-12';
const layarLebar = matchMedia('(min-width:1024px)'), akar = document.documentElement;
let laci = null, posisi = 0;

/** Aman dipanggil berkali-kali; hanya panggilan pertama yang mengembalikan posisi guliran. */
export function lepasGulir() {
  if (!laci) return; laci = null;
  akar.classList.remove('gulir-terkunci'); document.body.style.top = '';
  scrollTo({ top: posisi, behavior: 'instant' });
}
export function kunciGulir(d) {
  lepasGulir(); laci = d; posisi = scrollY;
  document.body.style.top = `${-posisi}px`; akar.classList.add('gulir-terkunci');
  const isi = d.querySelector('.dialog-isi');
  // Sentuhan pada area gelap dan kepala laci tidak menggulir apa pun; daftar menu tetap bergulir sendiri bila isinya melebihi layar.
  d.addEventListener('touchmove', (e) => { if (e.touches.length < 2 && e.cancelable && (!isi.contains(e.target) || isi.scrollHeight <= isi.clientHeight)) e.preventDefault(); }, { passive: false });
  d.addEventListener('close', () => { if (laci === d) lepasGulir(); });
}
/** Layar melebar ke tampilan Desktop: laci hanya milik HP. */
pantauMedia(layarLebar, () => { if (layarLebar.matches && laci) { laci.close(); lepasGulir(); } });
