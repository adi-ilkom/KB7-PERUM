// Dijalankan sebelum halaman digambar. Berkas biasa (bukan skrip di dalam index.html) supaya CSP bisa melarang skrip sisipan.
// Portal tidak boleh dibuka di dalam bingkai situs lain: pengguna bisa ditipu mengklik tombol yang tidak terlihat.
if (self !== top) { document.documentElement.style.display = 'none'; try { top.location = self.location.href; } catch { /* bingkai menolak: tetap disembunyikan */ } }
// Selalu Mode Terang sampai pengguna memilih sendiri; setelan gelap HP/browser sengaja tidak diikuti.
try { document.documentElement.dataset.tema = localStorage.getItem('kb7c_tema') === 'gelap' ? 'gelap' : 'terang'; } catch { document.documentElement.dataset.tema = 'terang'; }
// Tema warna portal pilihan Master Admin (js/lib/tema.js). Di sini hanya salinan terakhirnya, supaya warna tidak berkedip; nilai resminya datang bersama data awal.
// Warna bilah status HP tiap tema: halaman masuk terang, halaman masuk gelap, kepala portal. Sama dengan --g-latar dan --kop di css/app.css.
window.BILAH_TEMA = { biru: ['#F4F7FB', '#0D1D3A', '#0D2447'], hijau: ['#F4F7FB', '#121923', '#065F46'], merah: ['#F4F7FB', '#121923', '#991B1B'], ungu: ['#F4F7FB', '#121923', '#3730A3'], emas: ['#F4F7FB', '#121923', '#78350F'] };
try { const w = sessionStorage.getItem('kb7c_uji_warna') || localStorage.getItem('kb7c_tema_warna'); document.documentElement.dataset.warna = Array.isArray(BILAH_TEMA[w]) ? w : 'biru'; } catch { document.documentElement.dataset.warna = 'biru'; }
document.querySelector('meta[name=theme-color]').content = BILAH_TEMA[document.documentElement.dataset.warna][document.documentElement.dataset.tema === 'gelap' ? 1 : 0];
// Tawaran pasang dari browser bisa datang sebelum modul siap; dipakai js/lib/pwa.js.
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.TAWARAN_PASANG = e; }, { once: true });
// Browser lama: css/lawas.css (dibuat alat/css_lawas.py) memuat gaya yang sama dalam bentuk lama. Browser modern lulus semua tes dan tidak mengunduh apa pun.
if (!(window.CSS && [['inset', '0'], ['padding-inline', '0'], ['aspect-ratio', '1'], ['height', '1dvh'], ['color', 'color-mix(in srgb,red,red)']].every(([n, v]) => CSS.supports(n, v)) && ['a:has(b)', 'a:focus-visible', 'a:is(b)'].every((p) => CSS.supports(`selector(${p})`)))) {
  const v = document.currentScript.src.split('?')[1] || '';
  document.write(`<link rel="stylesheet" href="css/lawas.css?${v}"><script defer src="js/lawas-tata.js?${v}"><\/script>`);
}
