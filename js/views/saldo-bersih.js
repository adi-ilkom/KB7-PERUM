// Form sekali isi untuk Saldo Bersih 31 Desember 2026: saldo pembuka Januari 2027 dan centang warga yang sudah bayar IPL di muka.
import { html, rp, tgl, angka, namaBulan, bulanPendek, tambahBulan, bulanDari, labelAlamat } from '../lib/util.js?v=20261231-12';
import { dialog, kolom, konfirmasi } from '../lib/ui.js?v=20261231-12';
import { store, muatTahun, kasSiap, bolehSaldoBersih } from '../data/store.js?v=20261231-12';
import { kerjakan, batasDepan } from '../lib/app.js?v=20261231-12';
import { tanggalSaldoBersih, awalCatat, bulanTutup, bukuBesar, jepitMulai, iplDari, ketIpl, saldo } from '../lib/logic.js?v=20261231-12';

export const wajibSiap = () => { if (!kasSiap()) throw new Error('Database belum diperbarui untuk fitur ini. Jalankan migrasi-kas-tunggal.sql di SQL Editor Supabase.'); };
export const sudahSaldoBersih = () => !!store.db.settings.saldo_bersih_pada;
export const bisaSaldoBersih = () => bolehSaldoBersih() && !bulanTutup(store.db).length;
/** Pengingat di Beranda untuk Admin dan Bendahara, sampai Saldo Bersih diisi. */
export const pengingatSaldoBersih = () => bisaSaldoBersih() && !sudahSaldoBersih() && html`<div class="siaga mb-4 flex flex-wrap items-center gap-3 justify-between"><span><b>Saldo Bersih ${tgl(tanggalSaldoBersih(store.db))} belum diisi.</b> Isi supaya Saldo Kas Blok C mulai dari angka yang benar.</span><button class="tombol tombol-utama tombol-kecil" data-act="saldoBersih">Isi sekarang</button></div>`;
/** Kas Ronda sudah berjalan sejak 27 Desember 2026, jadi yang diisi adalah saldonya per tanggal itu; server menghitung selisihnya. */
const rondaSaatItu = (db, t0) => db.kompensasi_siap ? saldo(db, 'ronda', t0) : db.settings.saldo_awal_ronda;
export async function formSaldoBersih() {
  // Selama patokannya masih 10 Januari, server ikut melunasi tagihan Januari, jadi form ditahan sampai migrasinya dijalankan.
  if (kasSiap() && bulanDari(tanggalSaldoBersih(store.db)) >= store.db.settings.periode_mulai) throw new Error('Database belum diperbarui untuk Saldo Bersih 31 Desember 2026. Jalankan migrasi-mulai-januari.sql di SQL Editor Supabase.');
  if (store.db.kompensasi_siap) await muatTahun(tanggalSaldoBersih(store.db).slice(0, 4));
  wajibSiap(); const db = store.db, t0 = tanggalSaldoBersih(db), awal = db.settings.periode_mulai, isi = sudahSaldoBersih();
  if (!bisaSaldoBersih()) throw new Error('Saldo Bersih terkunci karena sudah ada buku yang ditutup.');
  const dobel = bukuBesar(db).filter((e) => !e.batal && e.tanggal <= t0 && !(e.dana === 'ronda' && db.kompensasi_siap));
  if (dobel.length) return dialog({ judul: 'Ada catatan sebelum Saldo Bersih', isi: html`<p>Uang sampai ${tgl(t0)} sudah termasuk saldo bersih. Batalkan dulu ${dobel.length} catatan ini supaya uangnya tidak terhitung dua kali, lalu buka form ini lagi.</p><ul class="grid gap-2 mt-3">${dobel.map((e) => html`<li class="catatan"><b>${e.ket || ketIpl(e)}</b><br>${tgl(e.tanggal)}, ${rp(e.jumlah)}. Batalkan di ${e.sumber === 'ipl' ? 'menu IPL' : e.sumber === 'kompensasi' ? 'Ronda, bagian Setoran' : e.dana === 'ronda' ? 'Keuangan, Kas Ronda' : 'Keuangan, Kas Blok C'}.</li>`)}</ul>`, kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Tutup</button>` });
  const akhir = bulanDari(batasDepan()), daftar = db.warga.filter((w) => w.status === 'Aktif').map((w) => {
    const bulan = []; for (let b = jepitMulai(w.mulai_ipl, db); b <= akhir; b = tambahBulan(b, 1)) bulan.push(b);
    const lunas = bulan.filter((b) => iplDari(db, w, b)?.termasuk_saldo_awal); return { w, bulan, lunas, dicatat: iplDari(db, w, awal) && !lunas.length };
  }).filter((x) => x.bulan[0] === awal); // Warga yang baru wajib IPL sesudah Januari tidak perlu dicentang.
  const rupiah = (nama, label, n) => kolom({ nama, label, tipe: 'rupiah', wajib: 1 }, n);
  const hitung = (d) => { d.querySelector('[data-jumlah]').textContent = `${d.querySelectorAll('[name=lunas]:checked').length} dari ${daftar.length} rumah dicentang`; for (const x of d.querySelectorAll('.sb-baris')) x.querySelector('select').hidden = !x.querySelector('input').checked; };
  const d = dialog({ judul: `Saldo Bersih ${tgl(t0)}`, isi: html`<p class="catatan mb-4">Isi saldo per ${tgl(t0)}. Angka ini menjadi saldo awal ${namaBulan(awal)}. Uang masuk, uang keluar, dan tagihan mulai ${tgl(awalCatat(db))} dicatat seperti biasa.</p>
      <div class="form-grid">${rupiah('kas', 'Saldo Kas Blok C', isi ? saldo({ ...db, lintas: null, buku: [] }, 'kas') : '')}${rupiah('ronda', `Kas Ronda per ${tgl(t0)} (isi 0 bila tidak ada)`, isi || db.kompensasi_siap ? Math.max(0, rondaSaatItu(db, t0)) : 0)}</div>${db.kompensasi_siap && html`<p class="bantuan">Kas Ronda terisi dari catatan yang sudah ada sampai ${tgl(t0)}. Ubah hanya bila uang yang dipegang berbeda. Catatan itu tidak terhitung dua kali.</p>`}
      <h3 class="font-bold text-navy mt-5">Warga yang sudah bayar IPL ${namaBulan(awal)} sampai ${tgl(t0)}</h3><p class="bantuan">Centang hanya bila uangnya sudah termasuk saldo di atas. Yang dicentang langsung hijau di menu IPL tanpa menambah saldo. Bila sudah bayar beberapa bulan, ganti pilihan bulannya.</p>
      <div class="flex flex-wrap items-center justify-between gap-2 mt-3"><b data-jumlah aria-live="polite"></b><button type="button" class="tombol tombol-garis tombol-kecil" data-act="semua">Centang semua</button></div>
      <input type="search" class="isian mt-2" placeholder="Cari nama atau alamat" aria-label="Cari warga" data-cari-sb autocomplete="off">
      <div class="sb-daftar">${daftar.map(({ w, bulan, lunas, dicatat }) => html`<div class="sb-baris" data-id="${w.id}" data-teks="${`${w.nama} ${w.no_rumah || ''}`.toLowerCase()}"><label><input type="checkbox" name="lunas" ${lunas.length > 0 && html`checked`} ${dicatat && html`disabled`}><span><b>${w.nama}</b><small>${dicatat ? 'Sudah dicatat lewat menu IPL' : labelAlamat(w.no_rumah)}</small></span></label><select class="isian isian-kecil" aria-label="Lunas sampai bulan untuk ${w.nama}">${bulan.map((b) => html`<option value="${b}" ${b === lunas[lunas.length - 1] && html`selected`}>s/d ${bulanPendek(b)}</option>`)}</select></div>`)}</div><p class="galat" role="alert" hidden></p>`,
    kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Batal</button><button type="button" class="tombol tombol-utama" data-act="simpan">Simpan Saldo Bersih</button>`,
    saatInput: (e) => { if (e.target.matches('[data-cari-sb]')) { const q = e.target.value.trim().toLowerCase(); for (const x of d.querySelectorAll('.sb-baris')) x.hidden = !!q && !x.dataset.teks.includes(q); } else hitung(d); },
    aksi: {
      semua() { for (const x of d.querySelectorAll('.sb-baris:not([hidden]) [name=lunas]:not(:disabled)')) x.checked = true; hitung(d); },
      async simpan() {
        const g = d.querySelector('.galat'), nilai = (n) => d.querySelector(`[name=${n}]`).value; g.hidden = true;
        try {
          if (!nilai('kas') || !nilai('ronda')) throw new Error('Isi kedua saldo. Bila tidak ada, isi 0.');
          const lunas = [...d.querySelectorAll('.sb-baris')].filter((x) => x.querySelector('input').checked).map((x) => ({ id: x.dataset.id, sampai: x.querySelector('select').value }));
          if (!await konfirmasi('Simpan saldo bersih?', `Kas Blok C ${rp(angka(nilai('kas')))}, Kas Ronda ${rp(angka(nilai('ronda')))}, dan ${lunas.length} rumah ditandai sudah bayar IPL. Masih bisa diperbaiki sampai buku ${namaBulan(awal)} ditutup.`, { ya: 'Simpan' })) return;
          await kerjakan('simpan_saldo_bersih', { p: { kas: angka(nilai('kas')), ronda: angka(nilai('ronda')), lunas } }, 'Saldo bersih tersimpan.'); d.close();
        } catch (e) { g.textContent = e.message; g.hidden = false; g.scrollIntoView({ block: 'nearest' }); }
      },
    } });
  hitung(d); return d;
}
