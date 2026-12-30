import { html, ikon, namaBulan, bulanPendek, tglPendek, linkWA, alamat, labelAlamat, sebutWarga, uraiRumah, rapiBlok, rapiNomor, cocokWarga } from '../lib/util.js?v=20261230-17';
import { kepala, kosong, pilih, cariKotak, formulir, konfirmasi, dialog, sibuk } from '../lib/ui.js?v=20261230-17';
import { store, hariIni, bolehWarga, bolehStatusRonda, adalahAdmin } from '../data/store.js?v=20261230-17';
import { app, kerjakan } from '../lib/app.js?v=20261230-17';
import { daftarGrup, pesertaRonda, hitungMulaiIpl, jepitMulai } from '../lib/logic.js?v=20261230-17';
import { unduhTemplate, bacaImpor } from '../lib/excel.js?v=20261230-17';
import { pasangKontak } from '../lib/kontak.js?v=20261230-17';

const v = { cari: '', status: '', grup: '' }, CAP = { Aktif: 'cap-hijau', Kosong: '', Pindah: 'cap-emas' };
// Patokan tetap: rumah Blok C1–C7 pada denah Peta (peta/peta-3d.html), tanpa nomor berakhiran A dan tanpa Blok B5.
const TOTAL_RUMAH = 105;
/** Aktif: berstatus Aktif di Blok C1–C7 tanpa akhiran A. Alamat yang belum diisi tetap dihitung supaya rumah berpenghuni tidak terbaca kosong. */
function hitungRumah(warga) {
  const masuk = (w) => { if (!w.no_rumah) return true; const r = uraiRumah(w.no_rumah); return !!r && /^C[1-7]$/.test(r.blok) && !/A$/.test(r.nomor); };
  const aktif = Math.min(TOTAL_RUMAH, warga.filter((w) => w.status === 'Aktif' && masuk(w)).length);
  return { aktif, kosong: TOTAL_RUMAH - aktif };
}
const ringkasan = ({ aktif, kosong }) => html`<span class="ringkas-rumah"><span>Total Blok C <b>${TOTAL_RUMAH}</b></span><span class="rumah-aktif">Aktif <b>${aktif}</b></span><span class="rumah-sisa">Kosong <b>${kosong}</b></span></span>`;
const regu = (w) => w.grup_ronda ? html`<span class="cap cap-navy">${ikon('shield', 'w-3.5 h-3.5')}Group ${w.grup_ronda}</span>` : pesertaRonda(w) ? html`<span class="cap">Belum masuk regu</span>` : w.status === 'Aktif' && html`<span class="cap cap-emas">Bebas Ronda</span>`;

function form(w) {
  const db = store.db, rumah = uraiRumah(w?.no_rumah), awal = jepitMulai('', db);
  const nilai = w ? { ...w, blok: rumah?.blok ?? w.no_rumah ?? '', nomor: rumah?.nomor ?? '', kategori: w.tanggal_masuk ? 'baru' : 'lama' } : { status: 'Aktif', kategori: 'lama', mulai_ipl: awal, wajib_ronda: true };
  const d = formulir({ judul: w ? `Ubah ${sebutWarga(w)}` : 'Tambah warga', nilai, saatInput: sesuaikan,
    fields: [
      { nama: 'nama', label: 'Nama kepala keluarga', wajib: 1, lebar: 1 },
      { nama: 'blok', label: 'Blok (opsional)', contoh: 'C1', kapital: 1, bantuan: 'Boleh dilengkapi nanti.' }, { nama: 'nomor', label: 'Nomor rumah (opsional)', contoh: '11', kapital: 1 },
      { nama: 'no_hp', label: 'No. HP (opsional)', tipe: 'tel', bantuan: 'Hanya terlihat oleh pengurus yang mengelola warga atau IPL.' }, { nama: 'status', label: 'Status hunian', tipe: 'select', opsi: ['Aktif', 'Kosong', 'Pindah'], bantuan: 'Kosong dan Pindah tidak ditagih IPL.' },
      { nama: 'kategori', label: 'Kategori warga & IPL', tipe: 'pilihan', opsi: [['lama', 'Warga Lama', 'Sudah tinggal'], ['baru', 'Warga Baru', 'Baru masuk']] },
      { nama: 'tanggal_masuk', label: 'Tanggal masuk', tipe: 'date', bantuan: 'Tgl 1–15: wajib IPL bulan berikutnya. Tgl 16–31: dua bulan berikutnya.' },
      { nama: 'mulai_ipl', label: 'Mulai wajib IPL', tipe: 'month', wajib: 1, min: awal, contoh: awal, bantuan: `Paling awal ${namaBulan(awal)}. Terisi otomatis, bisa diubah ke bulan yang lebih baru.` },
      bolehStatusRonda() && { nama: 'wajib_ronda', label: 'Wajib Ronda', tipe: 'cek', sakelar: 1, lebar: 1, bantuan: 'Matikan bila dibebaskan, misalnya janda, lansia, atau kondisi khusus. IPL tetap ditagih.' },
      w && { tipe: 'info', isi: html`<div class="catatan flex gap-2.5 items-start">${ikon('shield', 'w-5 h-5 mt-px')}<p>${w.grup_ronda ? html`<b>Group Ronda: Group ${w.grup_ronda}</b><br>Dikelola dan disinkronkan otomatis dari Menu Ronda.` : pesertaRonda(w) ? html`<b>Belum masuk regu ronda</b><br>Regu diatur di Menu Ronda.` : html`<b>Tidak dijadwalkan ronda</b><br>${w.status === 'Aktif' ? 'Warga ini ditandai Bebas Ronda.' : `Rumah berstatus ${w.status}.`}`}</p></div>` },
    ].filter(Boolean),
    simpan(n, kode) {
      const blok = rapiBlok(n.blok), nomor = rapiNomor(n.nomor), no_rumah = blok || nomor ? `${blok}/${nomor}` : '', lama = n.kategori === 'lama';
      if (no_rumah && !uraiRumah(no_rumah)) throw new Error(blok && nomor ? 'Periksa Blok dan Nomor Rumah. Contoh: Blok C1, nomor 11.' : 'Isi Blok dan Nomor Rumah keduanya, atau kosongkan keduanya.');
      if (!no_rumah && !n.nama) throw new Error('Isi nama kepala keluarga, atau Blok dan Nomor Rumah.');
      if (n.status === 'Aktif' && !lama && !n.tanggal_masuk) throw new Error('Isi tanggal masuk untuk Warga Baru.');
      // grup_ronda dikirim apa adanya; database mengabaikannya karena regu hanya diatur di Menu Ronda.
      return kerjakan('simpan_warga', { p: { id: w?.id, nama: n.nama, no_rumah, no_hp: n.no_hp, status: n.status, tanggal_masuk: lama ? null : n.tanggal_masuk || null, mulai_ipl: jepitMulai(n.mulai_ipl, db), wajib_ronda: n.wajib_ronda, grup_ronda: w?.grup_ronda || null, client_request_id: w ? undefined : kode } }, 'Data warga tersimpan.');
    } });
  function sesuaikan(e, f) {
    const x = f.elements, dari = e?.target?.name;
    if (e?.type === 'change' || !e) {
      if (dari === 'blok') { const u = uraiRumah(x.blok.value); x.blok.value = u?.blok ?? rapiBlok(x.blok.value); if (u) x.nomor.value = u.nomor; } if (dari === 'nomor') x.nomor.value = rapiNomor(x.nomor.value);
      if (dari === 'kategori') { if (x.kategori.value === 'baru') { if (!x.tanggal_masuk.value) x.tanggal_masuk.value = hariIni(); x.mulai_ipl.value = jepitMulai(hitungMulaiIpl(x.tanggal_masuk.value), db); } else x.mulai_ipl.value = awal; }
    }
    if (dari === 'tanggal_masuk' && x.tanggal_masuk.value) x.mulai_ipl.value = jepitMulai(hitungMulaiIpl(x.tanggal_masuk.value), db);
    // Rumah kosong tidak wajib bernama dan tidak ditagih, jadi isian IPL-nya disembunyikan.
    const aktif = x.status.value === 'Aktif', atur = (el, tampil) => { el.closest('.kolom').hidden = !tampil; };
    x.nama.required = aktif; f.querySelector('label[for=f-nama] span').hidden = !aktif;
    atur(x.kategori[0], aktif); atur(x.mulai_ipl, aktif); if (x.wajib_ronda) atur(x.wajib_ronda, aktif); atur(x.tanggal_masuk, aktif && x.kategori.value === 'baru'); x.mulai_ipl.disabled = !aktif;
  }
  const f = d.querySelector('form'); sesuaikan(null, f); pasangKontak(d);
  // Dijepit saat isian ditinggalkan, bukan saat diketik, supaya tahun bisa diketik utuh.
  f.elements.mulai_ipl.addEventListener('blur', (e) => { if (e.target.value && e.target.value < awal) e.target.value = awal; });
}
async function pratinjau(file) {
  const hasil = await bacaImpor(file, store.db), ok = hasil.filter((r) => !r.galat.length), salah = hasil.length - ok.length;
  dialog({ judul: 'Pratinjau impor', lebar: 'dialog-lebar', isi: html`<div class="flex flex-wrap gap-2 mb-3"><span class="cap cap-hijau">${ok.filter((r) => !r.lama).length} rumah baru</span><span class="cap cap-navy">${ok.filter((r) => r.lama).length} diperbarui</span>${salah ? html`<span class="cap cap-merah">${salah} baris bermasalah, dilewati</span>` : ''}</div>
    <div class="gulir border border-slate-200 rounded-xl max-h-[52vh] overflow-y-auto"><table class="tabel !text-sm"><thead><tr><th>Baris</th><th>Hasil</th><th>Nama</th><th>Alamat</th><th>Status</th><th>Masuk</th><th>Mulai IPL</th></tr></thead><tbody>${[...hasil].sort((a, b) => b.galat.length - a.galat.length).map((r) => html`<tr><td>${r.baris}</td><td>${r.galat.length ? html`<span class="text-red-700 font-semibold">${r.galat.join('. ')}</span>` : r.lama ? 'Perbarui' : 'Baru'}</td><td class="font-semibold">${r.data.nama || '-'}</td><td class="whitespace-nowrap">${labelAlamat(r.data.no_rumah)}</td><td>${r.data.status}</td><td class="whitespace-nowrap">${tglPendek(r.data.tanggal_masuk)}</td><td class="whitespace-nowrap">${bulanPendek(r.data.mulai_ipl)}</td></tr>`)}</tbody></table></div><p class="bantuan">Group ronda tidak ikut diimpor. Regu diatur di Menu Ronda; anggota yang namanya sama ditautkan otomatis.</p>`,
    kaki: html`<button class="tombol tombol-garis" data-tutup>Batal</button><button class="tombol tombol-utama" data-act="simpan" ${!ok.length && html`disabled`}>Simpan ${ok.length} rumah</button>`,
    aksi: { simpan: async (_, d) => { await kerjakan('impor_warga', { p_baris: ok.map((r) => r.data) }, `${ok.length} rumah berhasil diimpor.`); d.close(); } } });
}
const baris = (w, k) => html`<div class="rumah" role="row">
  <p class="r-nama" role="cell">${w.nama || html`<span class="text-slate-500">Tidak berpenghuni</span>`}</p>
  <span class="r-status" role="cell"><span class="cap ${CAP[w.status]}">${w.status}</span></span>
  <div class="r-rumah" role="presentation"><b class="r-alamat" role="cell">${labelAlamat(w.no_rumah)}</b><span class="r-regu" role="cell">${regu(w)}</span></div>
  <div class="r-detail" role="cell"><p>${w.status === 'Aktif' ? `Wajib IPL sejak ${namaBulan(w.mulai_ipl)}` : 'Tidak ditagih IPL'}</p>${w.no_hp && html`<a href="${linkWA(w.no_hp, '')}" target="_blank" rel="noopener" aria-label="WhatsApp ${w.nama} ${w.no_hp}">${ikon('phone', 'w-4 h-4')}${w.no_hp}</a>`}</div>
  ${k && html`<div class="r-aksi" role="cell"><button class="tombol tombol-garis tombol-kecil" data-act="ubah" data-id="${w.id}" aria-label="Edit ${sebutWarga(w)}">${ikon('pencil')}Edit</button>${adalahAdmin() && html`<button class="tombol tombol-garis tombol-kecil !text-red-700" data-act="hapus" data-id="${w.id}" aria-label="Hapus ${sebutWarga(w)}">${ikon('trash-2')}Hapus</button>`}</div>`}</div>`;
export default {
  render() {
    const db = store.db, k = bolehWarga(), daftar = db.warga.filter((w) => (!v.status || (v.status === 'tanpa' ? !w.no_rumah : w.status === v.status)) && (!v.grup || (v.grup === '-' ? pesertaRonda(w) && !w.grup_ronda : v.grup === 'bebas' ? w.status === 'Aktif' && !w.wajib_ronda : w.grup_ronda === v.grup)) && cocokWarga(w, v.cari));
    return html`<div class="kepala-warga">${kepala('Data Warga & Rumah', ringkasan(hitungRumah(db.warga)), k && html`<button class="tombol tombol-utama" data-act="tambah">${ikon('user-plus')}Tambah warga</button><button class="tombol tombol-garis" data-act="template">${ikon('file-spreadsheet')}Download Template Excel</button><label class="tombol tombol-garis" tabindex="0">${ikon('upload')}Impor Excel/CSV<input type="file" id="berkas" accept=".xlsx,.xls,.csv" class="sr-only" data-ubah="impor"></label>`)}</div>
      <div class="saringan">${cariKotak('cari-warga', v.cari)}${pilih('st-warga', 'status', v.status, [['', 'Semua status'], ['Aktif', 'Aktif'], ['Kosong', 'Kosong'], ['Pindah', 'Pindah'], ['tanpa', 'Alamat belum diisi']], 'Saring status')}${pilih('gr-warga', 'grup', v.grup, [['', 'Semua group'], ...daftarGrup(db).map((g) => [g, `Group ${g}`]), ['-', 'Belum masuk regu'], ['bebas', 'Bebas Ronda']], 'Saring group ronda')}</div>
      <div class="kartu kartu-rapat daftar-rumah ${k && 'ada-aksi'}" role="table" aria-label="Data warga">${daftar.length ? html`<div class="rumah-kepala" role="row"><span role="columnheader">Nama kepala keluarga</span><span role="columnheader">Alamat</span><span role="columnheader">Regu ronda</span><span role="columnheader">IPL & kontak</span><span role="columnheader">Status</span>${k && html`<span role="columnheader">Aksi</span>`}</div>${daftar.map((w) => baris(w, k))}`
        : kosong('users', db.warga.length ? 'Tidak ada yang cocok' : 'Belum ada data rumah', db.warga.length ? 'Ubah kata pencarian atau saringannya.' : k ? 'Tambahkan satu per satu, atau unduh template Excel lalu impor sekaligus.' : 'Pengurus belum memasukkan data rumah.')}</div>`;
  },
  ubah: { cari(x) { v.cari = x; app.gambar(); }, status(x) { v.status = x; app.gambar(); }, grup(x) { v.grup = x; app.gambar(); }, async impor(_, el) { const f = el.files[0]; if (!f) return; await sibuk(el.parentElement, () => pratinjau(f)); el.value = ''; } },
  aksi: {
    tambah: () => form(), ubah: (b) => form(store.db.warga.find((w) => w.id === b.dataset.id)), template: () => unduhTemplate(store.db),
    async hapus(b) { const w = store.db.warga.find((x) => x.id === b.dataset.id); if (await konfirmasi(`Hapus ${sebutWarga(w)}?`, `Gunakan hanya untuk data yang salah input. Bila warganya pindah, ubah statusnya menjadi Kosong atau Pindah.${w.grup_ronda ? ` Keanggotaan di Group ${w.grup_ronda} tidak ikut terhapus; keluarkan lewat Menu Ronda bila perlu.` : ''}`, { ya: 'Hapus', bahaya: true })) await kerjakan('hapus_warga', { p_id: w.id }, `${sebutWarga(w)} dihapus.`); },
  },
};
