// Penampil PDF di atas kanvas dengan PDF.js, dimuat hanya dari halaman Data PBB. PDF.js disimpan di assets/ (bukan CDN) karena pekerjanya
// (worker) harus seasal dengan portal. Halaman digambar saat mendekati layar dan dilepas saat jauh, supaya memori HP tetap kecil.
import { html, ikon } from './util.js?v=20261227-33';
import { gambarIkon } from './ui.js?v=20261227-33';
import { gantiAnak, akhirDari, cariAkhir, iCariAkhir, bytesBlob } from './lawas.js?v=20261227-33';

const ALAMAT = new URL('assets/pdfjs-4.10.38/', document.baseURI).href;
const BESAR = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4], MAKS_PIKSEL = 12e6;   // iPhone menolak kanvas di atas 16,7 juta piksel
// Salinan versi yang sama dengan sintaks lama (alat/lawas.py), untuk browser yang tidak bisa membaca berkas aslinya.
const LAWAS = new URL('assets/lawas/', document.baseURI).href;
const muatDari = (dari) => import(dari + 'pdf.min.mjs').then((m) => { m.GlobalWorkerOptions.workerSrc = dari + 'pdf.worker.min.mjs'; return m; });
let pustaka;
const muatPustaka = () => pustaka ?? (pustaka = (window.structuredClone ? muatDari(ALAMAT) : muatDari(LAWAS)).catch((e) => { if (e instanceof SyntaxError) return muatDari(LAWAS); throw e; }).catch((e) => { pustaka = null; throw e; }));

/** Mengembalikan { el, tutup }. el dipasang sendiri oleh pemanggil dan boleh dipindah tanpa menggambar ulang. */
export async function bukaPdf(blob) {
  const lib = await muatPustaka();
  const tugas = lib.getDocument({ data: new Uint8Array(await bytesBlob(blob)), isEvalSupported: false, verbosity: 0 });
  let dok, hal;
  try { dok = await tugas.promise; hal = await Promise.all(Array.from({ length: dok.numPages }, (_, i) => dok.getPage(i + 1))); } catch (e) {
    tugas.destroy(); throw new Error(e?.name === 'PasswordException' ? 'PDF ini dikunci kata sandi, jadi pratinjaunya tidak bisa ditampilkan.' : 'Isi PDF ini tidak bisa dibaca.');
  }
  const el = document.createElement('section'); el.className = 'pdf'; el.setAttribute('aria-label', 'Pratinjau dokumen');
  const tombol = (k, ik, label) => html`<button type="button" class="tombol-ikon" data-pdf="${k}" aria-label="${label}" title="${label}">${ikon(ik)}</button>`;
  el.innerHTML = html`<div class="pdf-bilah"><div>${tombol('naik', 'chevron-up', 'Halaman sebelumnya')}<span class="angka" data-hal aria-live="polite"></span>${tombol('turun', 'chevron-down', 'Halaman berikutnya')}</div><div>${tombol('kecil', 'zoom-out', 'Perkecil')}<button type="button" class="pdf-persen angka" data-pdf="pas" title="Kembali ke lebar layar"></button>${tombol('besar', 'zoom-in', 'Perbesar')}</div></div>
    <div class="pdf-area" data-gulir="pdf" tabindex="0" role="group" aria-label="Isi dokumen, bisa digulir">${hal.map((_, i) => html`<div class="pdf-hal" role="img" aria-label="Halaman ${i + 1} dari ${hal.length}"></div>`)}</div>`;
  gambarIkon(el);
  const area = el.querySelector('.pdf-area'), kotak = [...el.querySelectorAll('.pdf-hal')], asli = hal.map((h) => h.getViewport({ scale: 1 }));
  const kerja = new Map(), dekat = new Set();
  let besar = 1, lebar = 0, kini = 0, tunda = 0, usai = false;

  const lepas = (i) => { kerja.get(i)?.cancel(); kerja.delete(i); };
  async function gambarHal(i) {
    lepas(i); if (usai || !lebar) return;
    const css = lebar * besar, skala = Math.min(css * Math.min(3, Math.max(1.5, devicePixelRatio || 1)) / asli[i].width, Math.sqrt(MAKS_PIKSEL / (asli[i].width * asli[i].height)));
    const port = hal[i].getViewport({ scale: skala }), k = document.createElement('canvas'); k.width = Math.floor(port.width); k.height = Math.floor(port.height);
    const t = hal[i].render({ canvasContext: k.getContext('2d'), viewport: port }); kerja.set(i, t);
    try { await t.promise; if (kerja.get(i) === t) { gantiAnak(kotak[i], k); kerja.delete(i); } } catch (e) { if (e?.name !== 'RenderingCancelledException') console.error(e); }
  }
  const amati = new IntersectionObserver((daftar) => { for (const d of daftar) {
    const i = kotak.indexOf(d.target);
    if (d.isIntersecting) { if (!dekat.has(i)) { dekat.add(i); gambarHal(i); } } else if (dekat.delete(i)) { lepas(i); const k = kotak[i].firstChild; if (k) { k.width = k.height = 0; k.remove(); } }
  } }, { root: area, rootMargin: '60% 0px' });
  function tulis() {
    el.querySelector('[data-hal]').textContent = `${kini + 1} / ${hal.length}`; el.querySelector('[data-pdf=pas]').textContent = Math.round(besar * 100) + '%';
    for (const [k, mati] of [['naik', kini === 0], ['turun', kini === hal.length - 1], ['kecil', besar === BESAR[0]], ['besar', besar === akhirDari(BESAR)]]) el.querySelector(`[data-pdf=${k}]`).disabled = mati;
  }
  /** Ukuran baru dengan titik tengah layar tetap di tempatnya. */
  function tata() {
    const w = area.clientWidth - 16; if (w <= 0) return;
    const tengah = area.scrollTop + area.clientHeight / 2, p = kotak[kini], porsi = p.offsetHeight ? (tengah - p.offsetTop) / p.offsetHeight : 0, x = area.scrollWidth > area.clientWidth ? (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth : .5, awal = !lebar;
    lebar = w; kotak.forEach((e, i) => { e.style.width = lebar * besar + 'px'; e.style.height = lebar * besar * asli[i].height / asli[i].width + 'px'; });
    if (!awal) { area.scrollTop = p.offsetTop + porsi * p.offsetHeight - area.clientHeight / 2; area.scrollLeft = x * area.scrollWidth - area.clientWidth / 2; }
    tulis(); clearTimeout(tunda); tunda = setTimeout(() => dekat.forEach(gambarHal), awal ? 0 : 120);
  }
  const ubahBesar = (b) => { if (b !== besar) { besar = b; tata(); } };
  const ke = (i) => { area.scrollTo({ top: kotak[i].offsetTop - 8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  const AKSI = { naik: () => ke(Math.max(0, kini - 1)), turun: () => ke(Math.min(hal.length - 1, kini + 1)), pas: () => ubahBesar(1), kecil: () => ubahBesar(cariAkhir(BESAR, (b) => b < besar) ?? besar), besar: () => ubahBesar(BESAR.find((b) => b > besar) ?? besar) };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-pdf]'); if (b) AKSI[b.dataset.pdf](); });
  area.addEventListener('scroll', () => {
    const y = area.scrollTop + area.clientHeight / 2; let i = iCariAkhir(kotak, (k) => k.offsetTop <= y); if (i < 0) i = 0;
    if (area.scrollTop + area.clientHeight >= area.scrollHeight - 2 && area.scrollTop > 0) i = hal.length - 1;
    if (i !== kini) { kini = i; tulis(); }
  }, { passive: true });
  const ukur = new ResizeObserver(() => { if (area.clientWidth && area.clientWidth - 16 !== lebar) tata(); }); ukur.observe(area);
  kotak.forEach((k) => amati.observe(k)); tulis();
  return { el, tutup() { usai = true; clearTimeout(tunda); ukur.disconnect(); amati.disconnect(); for (const i of [...kerja.keys()]) lepas(i); for (const k of el.querySelectorAll('canvas')) k.width = k.height = 0; el.remove(); tugas.destroy(); } };
}
