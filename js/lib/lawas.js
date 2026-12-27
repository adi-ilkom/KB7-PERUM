// Pengganti fitur yang belum ada di browser lama (acuan terendah: Chrome 80 dan Safari 13.1). Berkas ini tidak mengubah prototype bawaan.
// Jangan memakai .at(), findLast(), toSorted(), structuredClone(), replaceChildren(), roundRect(), atau ||= / ??= / &&= di js/ dan peta/.

/** Sama dengan d.at(-1), untuk Array dan String. */
export const akhirDari = (d) => d[d.length - 1];
export function iCariAkhir(d, cocok) { for (let i = d.length - 1; i >= 0; i--) if (cocok(d[i], i, d)) return i; return -1; }
export const cariAkhir = (d, cocok) => d[iCariAkhir(d, cocok)];
/** Sama dengan structuredClone untuk data portal: objek biasa, Array, Map, Set, dan Date. */
export function salinDalam(x, kenal = new Map()) {
  if (x === null || typeof x !== 'object') return x;
  if (kenal.has(x)) return kenal.get(x);
  const catat = (y) => { kenal.set(x, y); return y; };
  if (x instanceof Date) return catat(new Date(x.getTime()));
  if (x instanceof Map) { const y = catat(new Map()); x.forEach((v, k) => y.set(salinDalam(k, kenal), salinDalam(v, kenal))); return y; }
  if (x instanceof Set) { const y = catat(new Set()); x.forEach((v) => y.add(salinDalam(v, kenal))); return y; }
  const y = catat(Array.isArray(x) ? new Array(x.length) : {}); for (const k of Object.keys(x)) y[k] = salinDalam(x[k], kenal); return y;
}
/** Sama dengan el.replaceChildren(...anak). */
export function gantiAnak(el, ...anak) { while (el.firstChild) el.firstChild.remove(); el.append(...anak); }
/** Isi Blob/File. Blob.arrayBuffer() dan Blob.text() baru ada di Safari 14. */
export const bytesBlob = (b) => new Response(b).arrayBuffer();
export const teksBlob = (b) => new Response(b).text();
/** MediaQueryList di Safari 13 belum mengenal addEventListener. */
export const pantauMedia = (m, f) => m.addEventListener ? m.addEventListener('change', f) : m.addListener(f);
export function kotakBulat(x, kiri, atas, w, h, r) {
  if (x.roundRect) return x.roundRect(kiri, atas, w, h, r);
  const j = Math.min(r, w / 2, h / 2); x.moveTo(kiri + j, atas);
  x.arcTo(kiri + w, atas, kiri + w, atas + h, j); x.arcTo(kiri + w, atas + h, kiri, atas + h, j); x.arcTo(kiri, atas + h, kiri, atas, j); x.arcTo(kiri, atas, kiri + w, atas, j); x.closePath();
}

// ---------- <dialog> untuk Safari di bawah 15.4 ----------
const tumpukan = [];
const teratas = () => tumpukan[tumpukan.length - 1];
function siapkanGaya() {
  if (document.getElementById('gaya-dialog')) return;
  // Ditaruh paling depan, jadi kedudukannya sama dengan gaya bawaan browser: css/app.css tetap menang.
  const g = document.createElement('style'); g.id = 'gaya-dialog';
  g.textContent = 'dialog{display:block;position:fixed;top:0;right:0;bottom:0;left:0;z-index:1000;height:-webkit-fit-content;height:fit-content;max-width:calc(100% - 6px - 2em);max-height:calc(100% - 6px - 2em);margin:auto}dialog:not([open]){display:none}.latar-dialog{position:fixed;top:0;right:0;bottom:0;left:0;z-index:1000;background:rgba(8,20,42,.55);touch-action:none}';
  document.head.prepend(g);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && teratas()) { e.preventDefault(); teratas().close(); } });
  document.addEventListener('focusin', (e) => { const d = teratas(); if (d && !d.contains(e.target)) fokusAwal(d); });
}
const fokusAwal = (d) => { const e = d.querySelector('[autofocus],button:not([disabled]),a[href],input:not([disabled]),select,textarea'); if (e) e.focus(); };
/** Menambahkan showModal() dan close() pada elemen dialog bila browser belum memilikinya. */
export function lengkapiDialog(d) {
  if (d.showModal) return d;
  siapkanGaya(); const latar = document.createElement('div'); latar.className = 'latar-dialog'; let asal = null;
  latar.addEventListener('click', () => d.click());   // seperti ::backdrop: ketukannya dianggap mengenai dialog itu sendiri
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  d.showModal = () => { asal = document.activeElement; d.before(latar); d.setAttribute('open', ''); tumpukan.push(d); fokusAwal(d); };
  d.close = () => {
    if (!d.hasAttribute('open')) return;
    d.removeAttribute('open'); latar.remove(); tumpukan.splice(tumpukan.indexOf(d), 1);
    if (asal && asal.isConnected) asal.focus({ preventScroll: true }); setTimeout(() => d.dispatchEvent(new Event('close')));
  };
  return d;
}
