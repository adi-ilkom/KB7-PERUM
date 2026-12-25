// Pembaruan otomatis. Berkas ini sengaja berdiri sendiri (tanpa import) supaya tetap berjalan
// walaupun modul lain gagal dimuat karena cache lama. Nomor versi hanya ada di <meta name="versi">
// index.html dan dinaikkan oleh `python alat/versi.py`. Berkas ini tidak pernah menghapus
// localStorage atau sesi masuk; ia hanya memuat ulang halaman.
(() => {
  const KUNCI = 'kb7c_pembaruan', JEDA = 5 * 60000, TENANG = 30000, ULANG = 10 * 60000;
  const sekarang = document.querySelector('meta[name=versi]')?.content || '';
  const angka = (v) => { const m = /^(\d{8})-(\d+)$/.exec(v); return m ? +m[1] * 1e4 + +m[2] : 0; };
  const portal = window.PORTAL = { versi: sekarang, belumSimpan: null, siap: null };
  let baru = '', cekTerakhir = 0, sentuh = 0;

  // Catatan percobaan per tab: { versi, waktu }. Pengaman agar tidak memuat ulang terus-menerus.
  const baca = () => { try { return JSON.parse(sessionStorage.getItem(KUNCI)) || {}; } catch { return {}; } };
  const tulis = (o) => { try { sessionStorage.setItem(KUNCI, JSON.stringify(o)); return baca().versi === o.versi; } catch { return false; } };

  /** Jangan memuat ulang saat ada formulir terbuka, isian berjalan, proses berjalan, atau absensi belum disimpan. */
  function aman() {
    const f = document.activeElement;
    return !document.querySelector('dialog[open],[aria-busy=true]') && !f?.matches?.('input,select,textarea')
      && ![...document.querySelectorAll('.gerbang input')].some((e) => e.value) && !portal.belumSimpan?.();
  }
  function terapkan() {
    if (!baru || !aman()) return;
    const c = baca(); if (c.versi === baru && Date.now() - c.waktu < ULANG) return;
    // Tanpa catatan percobaan tidak ada pengaman, jadi jangan memuat ulang sendiri.
    if (tulis({ versi: baru, waktu: Date.now() })) location.reload();
  }
  async function periksa() {
    if (document.hidden || baru || !angka(sekarang) || Math.abs(Date.now() - cekTerakhir) < TENANG) return;
    cekTerakhir = Date.now();
    try {
      // no-cache: selalu bertanya ke server, sekaligus menyegarkan salinan index.html di browser.
      const r = await fetch(location.pathname, { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) return;
      const v = /<meta name="versi" content="([^"]+)"/.exec(await r.text())?.[1];
      if (angka(v || '') > angka(sekarang)) { baru = v; tenang(); }
    } catch { /* offline: tetap pakai yang ada */ }
  }
  /** Terapkan bila halaman baru dibuka atau sudah 30 detik tidak disentuh. */
  const tenang = () => { if (baru && !document.hidden && Date.now() - sentuh > TENANG) terapkan(); };

  for (const n of ['pointerdown', 'keydown', 'input', 'wheel', 'touchmove']) addEventListener(n, () => { sentuh = Date.now(); }, { capture: true, passive: true });
  const kembali = () => { if (!document.hidden) { sentuh = 0; tenang(); periksa(); } };
  document.addEventListener('visibilitychange', kembali); addEventListener('pageshow', (e) => { if (e.persisted) kembali(); }); addEventListener('online', periksa);
  addEventListener('hashchange', () => setTimeout(terapkan)); // pindah halaman = saat yang wajar
  setInterval(periksa, JEDA); setInterval(tenang, 5000); periksa();

  /** Dipanggil main.js setelah layar pertama tampil. */
  portal.siap = (toast) => { const c = baca(); if (c.versi === sekarang && !c.kabar) { tulis({ ...c, kabar: 1 }); toast('Versi baru diterapkan.'); } };
})();
