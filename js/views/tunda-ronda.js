// Menunda malam ronda, membatalkannya, dan membagikan pengumumannya. Dipakai halaman Ronda; pemberitahuannya juga dipakai Beranda.
import { html, ikon, tgl, tglHari, tambahHari, pukulWIB, salin, linkWA, unduhBlob } from '../lib/util.js?v=20261227-24';
import { dialog, formulir, konfirmasi, toast } from '../lib/ui.js?v=20261227-24';
import { store, hariIni, bolehTunda } from '../data/store.js?v=20261227-24';
import { kerjakan } from '../lib/app.js?v=20261227-24';
import { ALASAN_LIBUR, MAKS_KET_LIBUR, jadwalPada, jadwalIkut, liburPada, malamBerikut, malamTunda, penggantiLibur, sebabLibur, grupPada, malamGeser, mundurTeks, majuTeks, hariPada, rondaAktif } from '../lib/logic.js?v=20261227-24';
import { malamSorot } from '../lib/waktu-ronda.js?v=20261227-24';
import { teksTunda, kartuTunda, berkasKartu } from '../lib/tunda.js?v=20261227-24';
import { gantiAnak } from '../lib/lawas.js?v=20261227-24';

const absenAkhir = () => store.db.lintas.absensi_terakhir;
/** Tombol tampil di malam terdekat. Bila absensinya sudah terisi, tombolnya tetap ada dan menjelaskan kenapa ditolak. */
export const bisaTunda = (t) => bolehTunda() && t >= hariIni() && !!grupPada(store.db, t) && t <= (malamTunda(store.db, hariIni(), pukulWIB(), absenAkhir())?.tanggal || '');
const bisaBatal = (t) => bolehTunda() && !(absenAkhir() >= t);
export const tombolTunda = (t) => bisaTunda(t) && html`<button class="tombol tombol-garis tombol-kecil" data-act="tundaRonda" data-t="${t}">${ikon('calendar-off')}Tunda / Liburkan</button>`;
const tombolBagikan = (t) => html`<button class="tombol tombol-garis tombol-kecil" data-act="bagikanTunda" data-t="${t}">${ikon('share-2')}Bagikan Pengumuman</button>`;
export const lencanaLibur = html`<span class="cap cap-merah !whitespace-normal">Ditiadakan — Digantikan Keamanan</span>`;

/** Baris jadwal untuk malam yang ditunda. */
export function barisLibur(t, kini) {
  const l = liburPada(store.db, t);
  return html`<div class="!items-start ${kini && 'bg-[var(--kini)]'}"><span class="tanpa-regu libur">${ikon('calendar-off', 'w-5 h-5')}</span><div class="min-w-0"><p class="font-bold text-navy">${tglHari(t)}</p><p class="mt-1">${lencanaLibur}</p><p class="text-[15px] text-slate-600 mt-1 break-words"><b>Alasan:</b> ${sebabLibur(l)}</p><p class="text-sm text-slate-600 break-words">Ditunda oleh ${l.oleh}. Seluruh regu setelahnya ${mundurTeks(hariPada(store.db, t))}.</p>
    <div class="flex flex-wrap gap-2 mt-2">${tombolBagikan(t)}${bisaBatal(t) && html`<button class="tombol tombol-garis tombol-kecil" data-act="batalTunda" data-t="${t}">${ikon('undo-2')}Batalkan Penundaan</button>`}</div></div></div>`;
}
/** Pemberitahuan resmi: di Beranda bila malam terdekat ditiadakan, dan di Absensi sebagai keterangan terkunci. */
export function kabarLibur(t, kunci) {
  const db = store.db, l = liburPada(db, t), p = l && penggantiLibur(db, t); if (!l) return '';
  return html`<section class="kabar-libur mb-4" role="status">${ikon(kunci ? 'lock' : 'calendar-off', 'w-6 h-6')}<div class="min-w-0"><h2>Ronda warga ${tglHari(t)} ditiadakan</h2><p>${kunci ? 'Absensi malam ini terkunci dan tidak dihitung sebagai jatah siapa pun. ' : ''}Pengamanan malam tersebut dialihkan kepada pihak keamanan.</p>
    <p class="break-words"><b>Alasan:</b> ${sebabLibur(l)}</p>${p && html`<p><b>Jadwal pengganti:</b> Group ${p.grup}, ${tglHari(p.tanggal)}. Regu setelahnya ikut ${mundurTeks(hariPada(db, t))}.</p>`}
    ${kunci ? html`<div class="mt-2">${tombolBagikan(t)}</div>` : html`<a href="#/ronda/jadwal" class="inline-block mt-2 font-semibold underline underline-offset-4">Lihat jadwal terbaru</a>`}</div></section>`;
}
export const kabarTerdekat = () => rondaAktif(store.db) ? kabarLibur(malamSorot()) : '';

/** Dua pilihan saja: teks WhatsApp dan kartu PNG. */
function bagikan(t) {
  const db = store.db, teks = teksTunda(db, t); let kartu = null;
  const berkas = () => new File([kartu.blob], berkasKartu(t), { type: 'image/png' }), siap = () => { if (!kartu) throw new Error('Kartu masih dibuat. Tunggu sebentar.'); };
  const d = dialog({ judul: 'Bagikan Pengumuman', lebar: 'dialog-lebar', isi: html`<div class="bagi-tunda"><section><h3>${ikon('message-circle')}Teks Pengumuman WhatsApp</h3><p class="teks-tunda" tabindex="0">${teks}</p>
      <div class="flex flex-wrap gap-2 mt-3"><button type="button" class="tombol tombol-utama" data-act="salinTeks">${ikon('copy')}Salin Teks</button><a class="tombol tombol-hijau" href="${linkWA('', teks)}" target="_blank" rel="noopener">${ikon('send')}Bagikan ke WhatsApp</a></div></section>
    <section><h3>${ikon('image')}Kartu Pengumuman (PNG)</h3><div class="kartu-tunda" aria-busy="true"><p>Membuat kartu…</p></div>
      <div class="flex flex-wrap gap-2 mt-3"><button type="button" class="tombol tombol-utama" data-act="unduhKartu" disabled>${ikon('image-down')}Unduh PNG</button><button type="button" class="tombol tombol-garis" data-act="kirimKartu" hidden>${ikon('share-2')}Bagikan Gambar</button></div></section></div>`,
    aksi: { async salinTeks() { await salin(teks); toast('Teks pengumuman disalin.'); }, unduhKartu() { siap(); unduhBlob(kartu.blob, berkasKartu(t)); },
      async kirimKartu() { siap(); try { await navigator.share({ files: [berkas()], title: 'Penyesuaian Jadwal Ronda' }); } catch (e) { if (e.name !== 'AbortError') throw new Error('Gambar belum bisa dibagikan dari browser ini. Pakai Unduh PNG.'); } } } });
  const wadah = d.querySelector('.kartu-tunda');
  // Gambar disiapkan lebih dulu: menu bagikan di iPhone hanya terbuka bila dipanggil langsung dari ketukan.
  kartuTunda(db, t).then((k) => {
    kartu = k; k.kanvas.setAttribute('role', 'img'); k.kanvas.setAttribute('aria-label', 'Kartu pengumuman. Isinya sama dengan teks WhatsApp.'); gantiAnak(wadah, k.kanvas);
    d.querySelector('[data-act=unduhKartu]').disabled = false; d.querySelector('[data-act=kirimKartu]').hidden = !navigator.canShare?.({ files: [berkas()] });
  }).catch((e) => { wadah.textContent = e.message; }).finally(() => wadah.removeAttribute('aria-busy'));
}

function formTunda(t, selesai) {
  const db = store.db, absen = absenAkhir(); if (absen >= t) throw new Error(`Absensi ronda ${tgl(absen)} sudah diisi, jadi malam ini tidak bisa ditunda.`);
  const grup = grupPada(db, t), ikut = jadwalIkut(db, jadwalPada(db, t)), ke = malamGeser(db, t), lain = malamBerikut(db, tambahHari(t, 1));
  const d = formulir({ judul: 'Tunda / Liburkan Ronda', tombol: 'Simpan Penundaan', bahaya: true, pengantar: html`<p class="mb-3">Malam ronda <b>${tglHari(t)}</b>, Group ${grup}.</p>`,
    fields: [{ nama: 'alasan', label: 'Alasan', tipe: 'pilihan', opsi: ALASAN_LIBUR.map((a) => [a, a, '']) },
      { nama: 'keterangan', label: 'Keterangan', tipe: 'textarea', lebar: 1, contoh: 'Opsional. Tampil di pengumuman warga.', bantuan: `Wajib untuk alasan Lainnya. Maksimal ${MAKS_KET_LIBUR} huruf.` },
      { tipe: 'info', isi: html`<div class="kabar-libur">${ikon('calendar-off')}<div class="min-w-0"><h3>Perubahan jadwal</h3><p>Group ${grup} digeser dari ${tgl(t)} ke ${tgl(ke)}${lain && `, dan seluruh regu di belakangnya otomatis ${mundurTeks(hariPada(db, t))}`}.${ikut.length > 0 && ` Jadwal berikutnya yang mulai ${tgl(ikut[0].jadwal.mulai)} ikut mundur ke ${tgl(ikut[0].ke)}.`}</p><p>Pengamanan malam ${tgl(t)} dialihkan kepada pihak keamanan.</p></div></div>` }],
    saatInput: (_, form) => { form.elements.keterangan.required = form.elements.alasan.value === 'Lainnya'; },
    async simpan(n) {
      if (!n.alasan) throw new Error('Pilih alasan penundaan.');
      await kerjakan('tunda_ronda', { p_tanggal: t, p_alasan: n.alasan, p_keterangan: n.keterangan }, `Ronda ${tgl(t)} ditiadakan. Jadwal regu sudah digeser.`);
      selesai?.(t); if (liburPada(store.db, t)) setTimeout(() => bagikan(t));
    } });
  d.querySelector('textarea').maxLength = MAKS_KET_LIBUR;
}
async function batal(t) {
  const p = penggantiLibur(store.db, t);
  if (await konfirmasi('Batalkan penundaan?', `Ronda ${tglHari(t)} kembali berjalan${p ? ` dengan Group ${p.grup}` : ''}, dan seluruh regu setelahnya ${majuTeks(hariPada(store.db, t))} ke jadwal semula.`, { ya: 'Batalkan Penundaan', bahaya: true })) await kerjakan('batal_tunda_ronda', { p_tanggal: t }, 'Penundaan dibatalkan. Jadwal kembali seperti semula.');
}
export const aksiTunda = (selesai) => ({ tundaRonda: (b) => formTunda(b.dataset.t, selesai), batalTunda: (b) => batal(b.dataset.t), bagikanTunda: (b) => bagikan(b.dataset.t) });
