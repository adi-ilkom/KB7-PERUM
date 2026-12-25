// Dijalankan sebelum halaman digambar. Berkas biasa (bukan skrip di dalam index.html) supaya CSP bisa melarang skrip sisipan.
// Portal tidak boleh dibuka di dalam bingkai situs lain: pengguna bisa ditipu mengklik tombol yang tidak terlihat.
if (self !== top) { document.documentElement.style.display = 'none'; try { top.location = self.location.href; } catch { /* bingkai menolak: tetap disembunyikan */ } }
// Selalu Mode Terang sampai pengguna memilih sendiri; setelan gelap HP/browser sengaja tidak diikuti.
try { document.documentElement.dataset.tema = localStorage.getItem('kb7c_tema') === 'gelap' ? 'gelap' : 'terang'; } catch { document.documentElement.dataset.tema = 'terang'; }
if (document.documentElement.dataset.tema === 'gelap') document.querySelector('meta[name=theme-color]').content = '#0D1D3A';
// Tawaran pasang dari browser bisa datang sebelum modul siap; dipakai js/lib/pwa.js.
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.TAWARAN_PASANG = e; }, { once: true });
