// Tautan Dokumentasi Foto, dipakai halaman (views/dokumentasi.js) dan mesin lokal (data/demo.js).
// Hanya alamat dan teksnya yang disimpan (tabel settings); fotonya tetap di Telegram atau layanan lain.

/** Nilai awal, sama dengan supabase/migrasi-dokumentasi.sql. */
export const FOTO_BAWAAN = { dok_foto_tautan: 'https://t.me/s/blokckb7', dok_foto_judul: 'Dokumentasi Foto Kegiatan Warga', dok_foto_ket: 'Kumpulan foto kegiatan Blok C. Bisa dibuka langsung di browser tanpa masuk akun.' };
export const adalahTelegram = (tautan) => /^https:\/\/(www\.)?(t|telegram)\.me(\/|$)/i.test(tautan);
/**
 * Merapikan tautan menjadi https. Link channel Telegram (t.me/nama) diubah ke pratinjau web (t.me/s/nama) supaya terbuka
 * tanpa aplikasi; link undangan (t.me/+...) dibiarkan. Padanan privat.rapi_tautan_foto.
 */
export function rapiTautanFoto(v) {
  let t = String(v ?? '').trim(); if (!t) throw new Error('Tautan foto wajib diisi.');
  t = /^https?:\/\//i.test(t) ? t.replace(/^https?:\/\//i, 'https://') : 'https://' + t;
  if (t.length > 500) throw new Error('Tautan foto maksimal 500 huruf.');
  if (!/^https:\/\/([a-z0-9-]+\.)+[a-z]{2,}(:[0-9]+)?([/?#][^\s<>"'\\]*)?$/i.test(t)) throw new Error('Tautan foto tidak valid. Contoh: https://t.me/namachannel');
  const m = t.match(/^https:\/\/(www\.)?(t|telegram)\.me\/([a-z][a-z0-9_]{3,31})\/?([?#].*)?$/i);
  return m ? `https://t.me/s/${m[3]}` : t;
}
