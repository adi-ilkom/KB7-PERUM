import { html, ikon } from '../lib/util.js?v=20261227-20';
import { ONLINE, store, muatData } from '../data/store.js?v=20261227-20';
import { gambarIkon } from '../lib/ui.js?v=20261227-20';
import { waktuMasuk } from '../lib/jam.js?v=20261227-20';
import { tombolTema } from '../lib/tema.js?v=20261227-20';
import { sapaanMasuk } from '../lib/sapaan.js?v=20261227-20';
import { kredit, tautanTentang } from '../lib/kredit.js?v=20261227-20';
import { tautanPasang } from '../lib/pwa.js?v=20261227-20';
import { app } from '../lib/app.js?v=20261227-20';
let cara = 'warga', galat = '', username = '';
async function masuk(kerja) {
  galat = '';
  try { await kerja(); if (!await muatData()) throw new Error('Akun ini belum terdaftar sebagai pengurus aktif.'); cara = 'warga'; username = ''; } catch (e) { galat = e.message; }
  app.gambar();
}
export default {
  render: () => html`<div class="gerbang">${tombolTema()}<section class="gerbang-merek"><img src="assets/logo-blok-c.png" alt="Logo Perumahan Kutabumi 7 Astina Blok C" width="210" height="210"><div><h1>Perumahan Kutabumi&nbsp;7 <br class="patah">Astina Blok C</h1><p class="alamat-penuh">RT 002/RW 016, Kelurahan Sukatani, Kecamatan Rajeg, Kabupaten Tangerang, Banten 15540</p><p class="alamat-ringkas">RT 002/RW 016, Sukatani, Rajeg</p></div></section>
    <section class="gerbang-isi${sapaanMasuk() && ' ada-sapaan'}">${waktuMasuk()}${sapaanMasuk()}<div class="kartu gerbang-kartu"><div class="pilih-masuk" role="tablist"><button type="button" role="tab" aria-selected="${String(cara === 'warga')}" data-act="cara" data-cara="warga">Warga</button><button type="button" role="tab" aria-selected="${String(cara === 'staff')}" data-act="cara" data-cara="staff">Pengurus</button></div>
    ${cara === 'warga' ? html`<form data-kirim="pin"><label for="pin" class="block font-semibold mb-2">PIN Warga (6 angka)</label><input id="pin" name="pin" class="isian pin-besar" type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" required><p class="bantuan">PIN dibagikan pengurus di grup warga. Anda bisa melihat semua laporan dan mengunduh PDF.</p>${galat && html`<p class="galat" role="alert">${galat}</p>`}<button type="submit" class="tombol tombol-utama w-full mt-4">${ikon('log-in')}Masuk</button></form>`
    : html`<form data-kirim="staff" class="grid gap-3"><div class="kolom"><label for="user">Username atau email</label><input id="user" name="user" class="isian" value="${username}" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required></div><div class="kolom"><label for="sandi">Password</label><div class="isian-sandi"><input id="sandi" name="sandi" type="password" class="isian" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required><button type="button" class="tombol-ikon" data-act="mata" aria-label="Tampilkan password" aria-pressed="false">${ikon('eye')}</button></div></div>${galat && html`<p class="galat !mt-0" role="alert">${galat}</p>`}<button type="submit" class="tombol tombol-utama w-full">${ikon('log-in')}Masuk sebagai pengurus</button></form>`}
    ${!ONLINE && html`<div class="catatan mt-4"><b>Akses contoh mode preview</b><br>${cara === 'warga' ? html`PIN Warga: <b>123456</b>` : html`admin / admin123<br>bendahara / bendahara123<br>rt / rt123`}</div>`}</div><div class="kredit-gerbang"><p>${kredit()}</p><div>${tautanTentang()}${tautanPasang()}</div></div></section></div>`,
  aksi: {
    cara(b) { cara = b.dataset.cara; galat = ''; app.gambar(); document.getElementById(cara === 'warga' ? 'pin' : 'user').focus(); },
    pin: (f) => masuk(() => store.backend.masukPin(f.elements.pin.value)),
    mata(b) {
      const el = document.getElementById('sandi'), buka = el.type === 'password';
      el.type = buka ? 'text' : 'password'; b.setAttribute('aria-pressed', String(buka)); b.setAttribute('aria-label', buka ? 'Sembunyikan password' : 'Tampilkan password');
      b.innerHTML = ikon(buka ? 'eye-off' : 'eye'); gambarIkon(b); el.focus();
    },
    staff(f) { username = f.elements.user.value.trim().toLowerCase(); return masuk(() => store.backend.masukStaff(username, f.elements.sandi.value)); },
  },
};
