// Dijalankan sebelum halaman digambar. Berkas biasa (bukan skrip di dalam index.html) supaya CSP bisa melarang skrip sisipan.
// Portal tidak boleh dibuka di dalam bingkai situs lain: pengguna bisa ditipu mengklik tombol yang tidak terlihat.
if (self !== top) { document.documentElement.style.display = 'none'; try { top.location = self.location.href; } catch { /* bingkai menolak: tetap disembunyikan */ } }
// Selalu Mode Terang sampai pengguna memilih sendiri; setelan gelap HP/browser sengaja tidak diikuti.
try { document.documentElement.dataset.tema = localStorage.getItem('kb7c_tema') === 'gelap' ? 'gelap' : 'terang'; } catch { document.documentElement.dataset.tema = 'terang'; }
// Tema warna portal pilihan Master Admin (js/lib/tema.js). Di sini hanya salinan terakhirnya, supaya warna tidak berkedip; nilai resminya datang bersama data awal.
// Warna bilah status HP tiap tema: halaman masuk terang, halaman masuk gelap, kepala portal. Sama dengan --g-latar dan --kop di css/app.css.
window.BILAH_TEMA = { biru: ['#F4F7FB', '#0D1D3A', '#0D2447'], hijau: ['#F0F8F5', '#032318', '#073B2E'], merah: ['#FEF4F5', '#2F1619', '#4C1122'], ungu: ['#F6F6FE', '#1D1B32', '#251D5E'], emas: ['#FBF7F0', '#291B05', '#3E2A0A'] };
try { const w = sessionStorage.getItem('kb7c_uji_warna') || localStorage.getItem('kb7c_tema_warna'); document.documentElement.dataset.warna = Array.isArray(BILAH_TEMA[w]) ? w : 'biru'; } catch { document.documentElement.dataset.warna = 'biru'; }
document.querySelector('meta[name=theme-color]').content = BILAH_TEMA[document.documentElement.dataset.warna][document.documentElement.dataset.tema === 'gelap' ? 1 : 0];
// Tawaran pasang dari browser bisa datang sebelum modul siap; dipakai js/lib/pwa.js.
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.TAWARAN_PASANG = e; }, { once: true });
