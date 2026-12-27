// Pelengkap css/lawas.css, hanya dimuat js/awal.js di browser lama. Mengerjakan yang tidak bisa ditulis dengan CSS lama:
// :has() menjadi penanda data-ada, jarak flex (gap) menjadi margin, 1dvh menjadi --dvh, dan :focus-visible menjadi data-papan.
(() => {
  const akar = document.documentElement;
  const baca = (n) => JSON.parse(atob(getComputedStyle(akar).getPropertyValue(n).trim()));
  const uji = document.createElement('div'); uji.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute'; uji.append(document.createElement('i'), document.createElement('i'));
  document.body.append(uji); const adaGap = uji.scrollHeight === 1; uji.remove();
  let ada = [], sela = '', tabTerakhir = null;

  // ---------- :has() ----------
  function cocok(e, isi) {
    if (isi[0] === '+') return !!e.nextElementSibling && e.nextElementSibling.matches(isi.slice(1));
    return !!e.querySelector(isi[0] === '>' ? ':scope ' + isi : isi);
  }
  function tandai() {
    const peta = new Map();
    for (const [n, isi, induk] of ada) for (const e of document.querySelectorAll(induk.join())) { if (!peta.has(e)) peta.set(e, new Set()); if (cocok(e, isi)) peta.get(e).add(n); }
    peta.forEach((s, e) => { const v = [...s].join(' '); if ((e.getAttribute('data-ada') || '') !== v) { if (v) e.setAttribute('data-ada', v); else e.removeAttribute('data-ada'); } });
  }

  // ---------- gap pada flex ----------
  const diubah = new Map();   // akar pohon -> Map elemen -> properti yang ditulis di style-nya
  const angka = (x) => parseFloat(x) || 0;
  function jarak(pohon, pemilih) {
    for (const [e, p] of diubah.get(pohon) || []) for (const n of p) e.style[n] = '';
    const melebar = [], beda = new Map(), tambah = (e, n, v) => { if (!v) return; if (!beda.has(e)) beda.set(e, {}); const o = beda.get(e); o[n] = (o[n] || 0) + v; };
    const gaya = new Map(), g = (e) => { let s = gaya.get(e); if (!s) gaya.set(e, s = getComputedStyle(e)); return s; };
    for (const e of pohon.querySelectorAll(pemilih)) {
      const s = g(e); if (!/flex/.test(s.display)) continue;
      const x = angka(s.columnGap), y = angka(s.rowGap); if (!x && !y) continue;
      const isi = [...e.childNodes].filter((c) => c.nodeType === 3 ? c.data.trim() : c.nodeType === 1 && g(c).display !== 'none' && !/absolute|fixed/.test(g(c).position));
      if (isi.length < 2) continue;
      if (s.flexWrap === 'nowrap') {
        const tegak = /column/.test(s.flexDirection);
        for (let i = 1; i < isi.length; i++) {
          const a = isi[i - 1], b = isi[i];
          if (a.nodeType === 1 && !(!tegak && /\bmr-auto\b/.test(a.className))) tambah(a, tegak ? 'marginBottom' : 'marginRight', tegak ? y : x);
          else if (b.nodeType === 1) tambah(b, tegak ? 'marginTop' : 'marginLeft', tegak ? y : x);
        }
      } else {
        // Jarak ditaruh di kanan dan bawah tiap anak, lalu kelebihannya di tepi wadah ditarik kembali.
        // Wadah berlatar tidak boleh ikut melebar, jadi bila bantalannya kurang jaraknya dibagi dua sisi.
        const polos = !angka(s.borderRightWidth) && /, 0\)$|transparent/.test(s.backgroundColor);
        for (const [ujung, awal, n] of [['Right', 'Left', x], ['Bottom', 'Top', y]]) {
          const muat = angka(s['padding' + ujung]) >= n, belah = !muat && !polos;
          for (const c of isi) if (c.nodeType === 1) { tambah(c, 'margin' + ujung, belah ? n / 2 : n); if (belah) tambah(c, 'margin' + awal, n / 2); }
          if (belah) { tambah(e, 'padding' + ujung, -n / 2); tambah(e, 'padding' + awal, -n / 2); } else tambah(e, (muat ? 'padding' : 'margin') + ujung, muat || ujung === 'Bottom' ? -n : -n - 1);   // 1px cadangan pembulatan
          if (n && !muat && polos && ujung === 'Right' && e.parentElement) {
            const i = g(e.parentElement), w = e.offsetWidth; if (w >= e.parentElement.clientWidth - angka(i.paddingLeft) - angka(i.paddingRight) - 1) melebar.push([e, w + n]);
          }
        }
      }
    }
    const tulis = []; beda.forEach((o, e) => { const p = Object.keys(o); tulis.push([e, p, p.map((n) => angka(g(e)[n]) + o[n] + 'px')]); });
    for (const [e, p, v] of tulis) p.forEach((n, i) => { e.style[n] = v[i]; });
    // Hanya wadah berlebar tetap (width:100%) yang perlu dilebarkan; yang lain sudah ikut melebar sendiri.
    const kurang = melebar.filter(([e, w]) => e.offsetWidth < w - 1);
    for (const [e, w] of kurang) e.style.width = w + 'px';
    diubah.set(pohon, new Map(tulis.map(([e, p]) => [e, p.concat(kurang.some(([m]) => m === e) ? 'width' : [])])));
  }
  const UMUM = 'header,footer,section,div,ul,ol,li,label';
  function bingkai(f) {
    let d; try { d = f.contentDocument; } catch { return; }
    if (!d || !d.body || !d.body.children.length) return;
    jarak(d.body, UMUM); f.contentWindow.dispatchEvent(new Event('resize'));
  }
  function tata() {
    tandai(); if (adaGap) return;
    diubah.forEach((_, p) => { if (!p.isConnected) diubah.delete(p); });
    jarak(document.body, sela);
    // Tab aktif digulir ke tengah oleh js/main.js sebelum jaraknya terpasang, jadi diulang sekali per tab.
    const tab = document.querySelector('.subtab [aria-current]');
    if (tab && tab !== tabTerakhir) { const t = tab.parentElement; t.scrollLeft = tab.offsetLeft - (t.clientWidth - tab.offsetWidth) / 2; }
    tabTerakhir = tab;
  }
  function ukuran() { if (!CSS.supports('height', '1dvh')) akar.style.setProperty('--dvh', innerHeight / 100 + 'px'); }

  // ---------- :focus-visible ----------
  let papan = false;
  addEventListener('keydown', (e) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) papan = true; }, true);
  addEventListener('pointerdown', () => { papan = false; }, true);
  addEventListener('focusin', (e) => {
    akar.toggleAttribute('data-papan', papan || !!e.target.matches && e.target.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range])')); tandai();
  }, true);
  addEventListener('focusout', tandai, true);

  function mulai() {
    ada = baca('--lawas-ada'); sela = baca('--lawas-sela').join(); ukuran(); tata();
    // Jam yang berdetik hanya mengganti teks, jadi tidak perlu menghitung ulang.
    const elemen = (d) => [...d].some((n) => n.nodeType === 1);
    new MutationObserver((m) => { if (m.some((x) => x.type === 'attributes' || elemen(x.addedNodes) || elemen(x.removedNodes))) tata(); })
      .observe(akar, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
    document.addEventListener('change', tandai);
    document.addEventListener('load', (e) => { if (!adaGap && e.target.tagName === 'IFRAME') bingkai(e.target); }, true);
    let antre = 0; addEventListener('resize', () => { ukuran(); cancelAnimationFrame(antre); antre = requestAnimationFrame(tata); });
  }
  // Skrip ini bisa jalan sebelum css/lawas.css selesai dimuat.
  const gaya = document.querySelector('link[href^="css/lawas.css"]');
  if (getComputedStyle(akar).getPropertyValue('--lawas-ada').trim()) mulai(); else gaya.addEventListener('load', mulai, { once: true });
})();
