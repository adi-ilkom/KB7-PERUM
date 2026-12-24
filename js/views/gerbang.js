import { html, ikon } from '../lib/util.js';
import { ONLINE, store, muatData } from '../data/store.js';
import { app } from '../lib/app.js';
let cara = 'warga', galat = '';
async function masuk(kerja) {
  galat = '';
  try { await kerja(); if (!await muatData()) throw new Error('Akun ini belum terdaftar sebagai pengurus aktif.'); cara = 'warga'; } catch (e) { galat = e.message; }
  app.gambar();
}
export default {
  render: () => html`<div class="gerbang"><section class="gerbang-merek"><img src="assets/logo-blok-c.png" alt="Logo Perumahan Kutabumi 7 Astina Blok C" width="210" height="210"><h1>Perumahan Kutabumi 7 Astina Blok C</h1><p>RT 002/RW 016, Kelurahan Sukatani, Kecamatan Rajeg, Kabupaten Tangerang, Banten 15540</p></section>
    <section class="gerbang-isi"><div class="kartu gerbang-kartu"><div class="pilih-masuk" role="tablist"><button type="button" role="tab" aria-selected="${String(cara === 'warga')}" data-act="cara" data-cara="warga">Warga / Ketua RT</button><button type="button" role="tab" aria-selected="${String(cara === 'staff')}" data-act="cara" data-cara="staff">Pengurus</button></div>
    ${cara === 'warga' ? html`<form data-kirim="pin"><label for="pin" class="block font-semibold mb-2">PIN Warga (6 angka)</label><input id="pin" name="pin" class="isian pin-besar" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" required><p class="bantuan">PIN dibagikan pengurus di grup warga. Anda bisa melihat semua laporan dan mengunduh PDF.</p>${galat && html`<p class="galat" role="alert">${galat}</p>`}<button type="submit" class="tombol tombol-utama w-full mt-4">${ikon('log-in')}Lihat laporan warga</button></form>`
    : html`<form data-kirim="staff" class="grid gap-3"><div class="kolom"><label for="user">Username atau email</label><input id="user" name="user" class="isian" autocomplete="username" autocapitalize="none" spellcheck="false" required></div><div class="kolom"><label for="sandi">Password</label><input id="sandi" name="sandi" type="password" class="isian" autocomplete="current-password" required></div>${galat && html`<p class="galat !mt-0" role="alert">${galat}</p>`}<button type="submit" class="tombol tombol-utama w-full">${ikon('log-in')}Masuk sebagai pengurus</button></form>`}
    ${!ONLINE && html`<div class="catatan mt-4"><b>Akses contoh mode preview</b><br>${cara === 'warga' ? html`PIN Warga: <b>123456</b>` : html`admin / admin123<br>bendahara / bendahara123<br>ronda / ronda123`}</div>`}</div><p class="text-sm text-slate-600 mt-5">Dibuat oleh Adi Putra</p></section></div>`,
  aksi: {
    cara(b) { cara = b.dataset.cara; galat = ''; app.gambar(); document.getElementById(cara === 'warga' ? 'pin' : 'user').focus(); },
    pin: (f) => masuk(() => store.backend.masukPin(f.elements.pin.value)),
    staff: (f) => masuk(() => store.backend.masukStaff(f.elements.user.value, f.elements.sandi.value)),
  },
};
