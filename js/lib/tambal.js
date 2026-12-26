// Menggambar ulang layar tanpa membuang isian yang sedang dipakai.
// Di iPhone (semua browser memakai WebKit), <select> yang dibuang saat pilihannya baru diketuk, lalu difokuskan lagi
// lewat elemen penggantinya, membuat menu bawaan terbuka kembali dan nyangkut. Karena itu isian ber-id, beserta semua
// induknya, dipertahankan sebagai elemen yang sama dan tidak pernah dipindah; hanya bagian lain yang diganti baru.
// Bingkai peta (iframe ber-id) ikut dipertahankan: bila dipindah atau dibuat ulang, isinya dimuat dari awal.
const ISIAN = 'select[id],textarea[id],input[id]:not([type=file]),iframe[id]';
const isian = (n) => n.nodeType !== 1 ? [] : n.matches(ISIAN) ? [n] : [...n.querySelectorAll(ISIAN)];

function samakanAtribut(lama, baru) {
  for (const { name } of [...lama.attributes]) if (!baru.hasAttribute(name)) lama.removeAttribute(name);
  for (const { name, value } of baru.attributes) if (lama.getAttribute(name) !== value) lama.setAttribute(name, value);
}
/** Pilihan yang tidak berubah tidak disentuh, supaya menu yang sedang terbuka tidak terganggu. */
function samakanPilihan(lama, baru) {
  const a = [...lama.options], b = [...baru.options];
  b.forEach((o, i) => {
    if (!a[i]) return lama.append(o);
    if (a[i].value !== o.value) a[i].value = o.value;
    if (a[i].textContent !== o.textContent) a[i].textContent = o.textContent;
  });
  for (const o of a.slice(b.length)) o.remove();
}
function samakanIsian(lama, baru) {
  const nilai = baru.value, centang = baru.checked;   // dibaca dulu: pilihan baru bisa berpindah ke elemen lama
  samakanAtribut(lama, baru);
  if (lama.matches('select')) samakanPilihan(lama, baru);
  if (lama.matches('[type=checkbox],[type=radio]')) { if (lama.checked !== centang) lama.checked = centang; } else if (lama.value !== nilai) lama.value = nilai;
}
function tambalAnak(lama, baru) {
  let kini = lama.firstChild;
  for (const n of [...baru.childNodes]) {
    const id = new Set(isian(n).map((e) => e.id)); let o = id.size ? kini : null;
    while (o && !(o.nodeName === n.nodeName && isian(o).some((e) => id.has(e.id)))) o = o.nextSibling;
    if (!o) { lama.insertBefore(n, kini); continue; }
    while (kini !== o) { const x = kini.nextSibling; kini.remove(); kini = x; }
    kini = o.nextSibling;
    if (o.matches(ISIAN)) samakanIsian(o, n); else { samakanAtribut(o, n); tambalAnak(o, n); }
  }
  while (kini) { const x = kini.nextSibling; kini.remove(); kini = x; }
}
/** Pengganti `wadah.innerHTML = isi`. */
export function tambal(wadah, isi) { const t = document.createElement('template'); t.innerHTML = isi; tambalAnak(wadah, t.content); }
