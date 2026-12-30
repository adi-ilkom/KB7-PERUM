import { html, ikon, nomorWA } from '../lib/util.js?v=20261230-17';
import { kepala, kosong, formulir, konfirmasi } from '../lib/ui.js?v=20261230-17';
import { store, adalahAdmin } from '../data/store.js?v=20261230-17';
import { kerjakan } from '../lib/app.js?v=20261230-17';
import { KERANGKA, kelompokkan, rapiHp, tampilHp, rapiAlamat } from '../lib/struktur.js?v=20261230-17';
import { pasangKontak, pasangSaranWarga } from '../lib/kontak.js?v=20261230-17';

// Bagian `struktur` dikirim server setelah migrasi-struktur-pengurus.sql dijalankan.
const siap = () => !!store.db.struktur, data = () => store.db.struktur || [];
const cari = (b) => data().find((x) => x.id === b.dataset.id);
const bandingkan = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

const kartu = (x, i, n, admin) => html`<li class="kartu pengurus"><p class="p-jabatan">${x.jabatan}</p><h3>${x.nama}</h3>
  ${x.alamat && html`<p class="p-baris">${ikon('map-pin', 'w-4 h-4')}<span>${x.alamat}</span></p>`}${x.keterangan && html`<p class="p-ket">${x.keterangan}</p>`}
  ${x.no_hp && html`<div class="p-kontak"><p class="p-hp angka">${ikon('phone', 'w-4 h-4')}<span>${tampilHp(x.no_hp)}</span></p><a class="tombol tombol-hijau tombol-kecil" href="https://wa.me/${nomorWA(x.no_hp)}" target="_blank" rel="noopener" aria-label="Hubungi WA ${x.nama}">${ikon('message-circle')}Hubungi WA</a></div>`}
  ${admin && html`<div class="p-aksi"><button type="button" class="tombol-ikon" id="naik-${x.id}" data-act="naik" data-id="${x.id}" aria-label="Naikkan urutan ${x.nama}" ${!i && html`disabled`}>${ikon('arrow-up')}</button><button type="button" class="tombol-ikon" id="turun-${x.id}" data-act="turun" data-id="${x.id}" aria-label="Turunkan urutan ${x.nama}" ${i === n - 1 && html`disabled`}>${ikon('arrow-down')}</button><button type="button" class="tombol-ikon ml-auto" data-act="ubah" data-id="${x.id}" aria-label="Edit ${x.nama}">${ikon('pencil')}</button><button type="button" class="tombol-ikon hapus" data-act="hapus" data-id="${x.id}" aria-label="Hapus ${x.nama}">${ikon('trash-2')}</button></div>`}</li>`;

const saran = (isian, label, daftar, nilai) => html`<div class="saran" role="group" aria-label="${label}">${daftar.map((s) => html`<button type="button" data-saran="${isian}" data-nilai="${s}" aria-pressed="${String(bandingkan(s, nilai))}">${s}</button>`)}</div>`;
const saranKelompok = (nilai) => saran('kelompok', 'Saran kelompok', [...new Set([...Object.keys(KERANGKA), ...kelompokkan(data()).map(([k]) => k)])], nilai);
/** Saran jabatan mengikuti kelompok: jabatan standar, ditambah yang sudah pernah dipakai di kelompok itu. */
function saranJabatan(kelompok, nilai) {
  const baku = Object.entries(KERANGKA).find(([k]) => bandingkan(k, kelompok))?.[1] || [], dipakai = data().filter((x) => bandingkan(x.kelompok, kelompok)).map((x) => x.jabatan);
  return saran('jabatan', 'Saran jabatan', [...new Set([...baku, ...dipakai])], nilai);
}
function form(x) {
  const nilai = x || { kelompok: 'Pengurus Inti', jabatan: '' };
  const d = formulir({ judul: x ? 'Edit pengurus' : 'Tambah pengurus', nilai, saatInput: () => segarkan(),
    fields: [
      { nama: 'kelompok', label: 'Kelompok', wajib: 1, lebar: 1 },
      { tipe: 'info', isi: html`<div data-wadah="kelompok">${saranKelompok(nilai.kelompok)}</div><p class="bantuan">Pilih saran atau ketik nama kelompok baru.</p>` },
      { nama: 'jabatan', label: 'Jabatan', wajib: 1, lebar: 1, contoh: 'mis. Ketua RT' },
      { tipe: 'info', isi: html`<div data-wadah="jabatan">${saranJabatan(nilai.kelompok, nilai.jabatan)}</div><p class="bantuan">Pilih saran atau ketik jabatan atau seksi lain.</p>` },
      { nama: 'nama', label: 'Nama lengkap', wajib: 1, lebar: 1 },
      { nama: 'alamat', label: 'Alamat rumah (opsional)', contoh: 'mis. Blok C1 No. 11', bantuan: 'Boleh kosong atau di luar Blok C.' },
      { nama: 'no_hp', label: 'Nomor HP / WA (opsional)', tipe: 'tel', contoh: '0812...', bantuan: 'Nomor ini tampil untuk semua warga.' },
      { nama: 'keterangan', label: 'Keterangan / tugas singkat (opsional)', tipe: 'textarea', lebar: 1 },
    ],
    simpan: (n, kode) => kerjakan('simpan_struktur_pengurus', { p: { ...n, alamat: rapiAlamat(n.alamat), no_hp: rapiHp(n.no_hp), id: x?.id, client_request_id: x ? undefined : kode } }, 'Data pengurus tersimpan.') });
  const f = d.querySelector('form'), isi = f.elements; pasangSaranWarga(d, store.db.warga); pasangKontak(d);
  function segarkan() {
    d.querySelector('[data-wadah=kelompok]').innerHTML = saranKelompok(isi.kelompok.value);
    d.querySelector('[data-wadah=jabatan]').innerHTML = saranJabatan(isi.kelompok.value, isi.jabatan.value);
  }
  f.addEventListener('click', (e) => {
    const b = e.target.closest('[data-saran]'); if (!b) return; const { saran: s, nilai: v } = b.dataset;
    isi[s].value = v; segarkan(); [...d.querySelectorAll(`[data-saran=${s}]`)].find((k) => k.dataset.nilai === v)?.focus();
  });
}
/** Tukar dengan tetangganya, lalu kirim urutan lengkap kelompok itu. */
const geser = (arah) => async (b) => {
  const x = cari(b), ids = kelompokkan(data()).find(([k]) => k === x.kelompok)[1].map((y) => y.id), i = ids.indexOf(x.id), j = i + arah;
  if (j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]]; await kerjakan('urutkan_struktur_pengurus', { p_ids: ids });
};
export default {
  render() {
    const admin = adalahAdmin(), d = kelompokkan(data());
    return html`${kepala('Struktur Pengurus', 'Susunan pengurus lingkungan Blok C beserta kontaknya.', admin && siap() && html`<button class="tombol tombol-utama" data-act="tambah">${ikon('plus')}Tambah pengurus</button>`)}
      ${admin && !siap() && html`<div class="siaga mb-4"><b>Database belum diperbarui.</b> Jalankan migrasi-struktur-pengurus.sql di SQL Editor Supabase agar pengurus bisa ditambahkan.</div>`}
      ${d.length ? d.map(([k, isi]) => html`<section class="kelompok"><h2>${k}</h2><ul>${isi.map((x, i) => kartu(x, i, isi.length, admin))}</ul></section>`)
        : html`<div class="kartu">${kosong('network', 'Struktur pengurus belum diisi', admin && siap() ? 'Mulai dari Ketua RW atau Ketua RT lewat tombol Tambah pengurus.' : 'Susunan pengurus akan tampil di sini setelah diisi Admin.')}</div>`}`;
  },
  aksi: {
    tambah: () => form(), ubah: (b) => form(cari(b)), naik: geser(-1), turun: geser(1),
    async hapus(b) { const x = cari(b); if (await konfirmasi(`Hapus ${x.nama}?`, `${x.jabatan} di kelompok ${x.kelompok}. Data yang dihapus tidak bisa dikembalikan.`, { ya: 'Hapus', bahaya: true })) await kerjakan('hapus_struktur_pengurus', { p_id: x.id }, `${x.nama} dihapus dari struktur.`); },
  },
};
