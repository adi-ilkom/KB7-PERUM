import { alamatNama, html, ikon, rp, tglPendek, namaBulan, rangkumBulan, waktuWIB, bulanDari } from '../lib/util.js?v=20261225-10';
import { kepala, subTab, kosong, pilih, formulir, konfirmasi } from '../lib/ui.js?v=20261225-10';
import { store, hariIni, bolehKeuangan, bolehTutupBuku, adalahAdmin } from '../data/store.js?v=20261225-10';
import { app, kerjakan, tanggalInput, bulanKini, daftarBulan } from '../lib/app.js?v=20261225-10';
import { KANTONG, POS, bukuBesar, ringkasBulan, kewajibanBulan, saldo, terkunci, totalGaji } from '../lib/logic.js?v=20261225-10';
import { pdfLaporanBulanan } from '../lib/pdf.js?v=20261225-10';

const v = { bulan: null, kantong: '', semua: false };
const KATEGORI = ['Gaji Keamanan', 'Lampu Jalan', 'Fasum', 'Kebersihan', 'Acara Warga', 'Sosial', 'Donasi', 'Operasional Ronda', 'Administrasi', 'Lainnya'];
const bulan = () => v.bulan ??= bulanKini();
const pilihBulan = () => pilih('pilih-bulan', 'bulan', bulan(), daftarBulan().map((b) => [b, namaBulan(b) + (terkunci(store.db, b) ? ' (tutup)' : '')]), 'Pilih bulan');

function arus() {
  const db = store.db, r = ringkasBulan(db, bulan()), kunci = terkunci(db, bulan());
  const semua = bukuBesar(db).filter((e) => bulanDari(e.tanggal) === bulan() && (!v.kantong || e.pos[v.kantong])).reverse(), daftar = v.semua ? semua : semua.slice(0, 40);
  return html`<div class="flex flex-wrap gap-2 mb-3">${pilihBulan()}${pilih('pilih-kantong', 'kantong', v.kantong, [['', 'Semua kantong'], ...POS.map((k) => [k, KANTONG[k].nama])], 'Pilih kantong dana')}${kunci && html`<span class="cap cap-navy">${ikon('lock', 'w-4 h-4')}Buku ditutup</span>`}</div>
    <div class="kartu kartu-rapat gulir mb-3"><table class="tabel tabel-saldo"><thead><tr><th>Kantong dana</th><th class="ka">Saldo awal</th><th class="ka">Masuk</th><th class="ka">Keluar</th><th class="ka">Saldo akhir</th></tr></thead><tbody>${POS.map((k) => html`<tr><td class="font-semibold">${KANTONG[k].nama}</td><td class="ka">${rp(r[k].awal)}</td><td class="ka text-hijau">${rp(r[k].masuk)}</td><td class="ka text-red-700">${rp(r[k].keluar)}</td><td class="ka font-bold text-navy">${rp(r[k].akhir)}</td></tr>`)}</tbody></table></div>
    <div class="kartu kartu-rapat">${semua.length ? html`<div class="daftar">${daftar.map((e) => { const n = v.kantong ? e.pos[v.kantong] : e.jumlah, masuk = e.jenis === 'masuk'; return html`<div><div class="flex-1 min-w-0"><p class="font-semibold break-words">${e.ket || html`IPL ${alamatNama(e.no_rumah, e.nama)}, ${rangkumBulan(e.bulan)}`}</p><p class="text-sm text-slate-600">${tglPendek(e.tanggal)}, ${e.kategori}${e.sumber === 'ipl' && !v.kantong ? html`. Kas ${rp(e.pos.kas)}, Sampah ${rp(e.pos.sampah)}, Rukem ${rp(e.pos.rukem)}` : e.sumber === 'ipl' ? '' : html`, ${KANTONG[Object.keys(e.pos)[0]].nama}`}</p></div>
      <b class="angka whitespace-nowrap ${masuk ? 'text-hijau' : 'text-red-700'}">${masuk ? '+' : '−'}${rp(n)}</b>${bolehKeuangan() && e.sumber === 'manual' && !kunci ? html`<span class="flex -mr-2"><button class="tombol-ikon" data-act="ubahTransaksi" data-id="${e.id}" aria-label="Ubah ${e.ket}">${ikon('pencil')}</button><button class="tombol-ikon hapus" data-act="hapusTransaksi" data-id="${e.id}" aria-label="Hapus ${e.ket}">${ikon('trash-2')}</button></span>` : ''}</div>`; })}</div>
      ${semua.length > daftar.length && html`<button class="tombol tombol-garis m-3" data-act="semua">Tampilkan semua ${semua.length} transaksi</button>`}` : kosong('receipt-text', 'Belum ada transaksi', `Tidak ada catatan pada ${namaBulan(bulan())} untuk pilihan ini.`)}</div>`;
}
function kewajiban() {
  const db = store.db, b = bulan();
  return html`<div class="mb-3">${pilihBulan()}</div><div class="grid gap-3 lg:grid-cols-3">${kewajibanBulan(db, b).map((k) => html`<div class="kartu dana w-${KANTONG[k.kantong].warna} flex flex-col"><div class="flex items-center gap-3"><span class="dana-ikon">${ikon({ gaji: 'shield-check', sampah: 'trash-2', rukem: 'heart-handshake' }[k.jenis])}</span><h2>${k.nama}</h2></div><p class="nilai angka mt-3">${rp(k.nominal)}</p>
    <p class="text-[15px] text-slate-600 mt-1 mb-4">${k.jenis === 'gaji' ? `${db.settings.jumlah_petugas} orang × ${rp(db.settings.gaji_per_orang)}, utuh tanpa potongan.` : k.bayar ? 'Jumlah yang sudah disetor.' : `Porsi IPL ${namaBulan(b)} ${rp(k.hitung.bulanIni)}${k.hitung.susulan > 0 ? ` ditambah susulan bulan sebelumnya ${rp(k.hitung.susulan)}` : ''}.`} Memotong ${KANTONG[k.kantong].nama}.</p>
    <div class="mt-auto">${k.bayar ? html`<div class="flex flex-wrap items-center justify-between gap-2"><span class="cap cap-hijau">${ikon('check', 'w-4 h-4')}Lunas ${tglPendek(k.bayar.tanggal)}</span>${bolehKeuangan() && !terkunci(db, bulanDari(k.bayar.tanggal)) && html`<button class="tombol tombol-garis tombol-kecil" data-act="batalKewajiban" data-id="${k.bayar.id}">Batalkan</button>`}</div>`
      : bolehKeuangan() ? html`<button class="tombol tombol-utama w-full" data-act="bayarKewajiban" data-jenis="${k.jenis}" ${!k.nominal && html`disabled`}>${ikon('check')}${k.jenis === 'gaji' ? 'Bayar gaji' : 'Tandai sudah disetor'}</button>` : html`<span class="cap cap-emas">Belum dibayar</span>`}</div></div>`)}</div>
    <p class="catatan mt-3">IPL yang dibayar di muka tetap disimpan untuk bulannya, dan IPL yang telat dibayar ikut masuk ke setoran berikutnya.</p>`;
}
const tutup = () => {
  const db = store.db;
  return html`<p class="catatan mb-3">Menutup buku mengunci semua transaksi dan pembayaran IPL yang dicatat pada bulan itu. Tunggakan bulan tertutup tetap bisa dibayar dan masuk ke bulan yang masih terbuka. Hanya Admin yang bisa membuka kembali.</p>
  <div class="kartu kartu-rapat daftar">${daftarBulan().map((b) => { const t = db.tutup_buku.find((x) => x.bulan === b); return html`<div class="flex-wrap"><div class="flex-1 min-w-[180px]"><p class="font-bold text-navy">${namaBulan(b)}</p><p class="text-sm text-slate-600">${t ? `Ditutup oleh ${t.ditutup_oleh}, ${waktuWIB(t.ditutup_pada)}` : 'Masih terbuka'}</p></div><button class="tombol tombol-garis tombol-kecil" data-act="laporan" data-bulan="${b}">${ikon('file-down')}PDF</button>
    ${t ? adalahAdmin() ? html`<button class="tombol tombol-garis tombol-kecil" data-act="bukaBuku" data-bulan="${b}">${ikon('lock-open')}Buka kembali</button>` : html`<span class="cap cap-navy">${ikon('lock', 'w-4 h-4')}Terkunci</span>` : bolehTutupBuku() && html`<button class="tombol tombol-utama tombol-kecil" data-act="tutupBuku" data-bulan="${b}">${ikon('lock')}Tutup Buku</button>`}</div>`; })}</div>`;
};
function formTransaksi(t, jenis) {
  const j = t?.jenis || jenis;
  formulir({ judul: `${t ? 'Ubah' : 'Catat'} ${j === 'masuk' ? 'Pemasukan' : 'Pengeluaran'}`, nilai: t || { tanggal: tanggalInput(), kantong: v.kantong || 'kas', kategori: 'Lainnya' },
    pengantar: !t && j === 'masuk' && html`<p class="catatan mb-4">Untuk pemasukan selain IPL. Pembayaran IPL dicatat dari menu IPL Warga supaya pecahannya otomatis.</p>`,
    fields: [{ nama: 'tanggal', label: 'Tanggal', tipe: 'date', wajib: 1, min: store.db.settings.periode_mulai + '-01' }, { nama: 'jumlah', label: 'Jumlah', tipe: 'rupiah', wajib: 1 }, { nama: 'kantong', label: j === 'masuk' ? 'Masuk ke kantong' : 'Diambil dari kantong', tipe: 'select', opsi: POS.map((k) => [k, KANTONG[k].nama]) }, { nama: 'kategori', label: 'Kategori', daftar: KATEGORI }, { nama: 'keterangan', label: 'Keterangan', wajib: 1, lebar: 1, contoh: j === 'masuk' ? 'mis. Donasi warga untuk acara 17 Agustus' : 'mis. Ganti lampu jalan C3' }],
    simpan: async (n) => {
      const sisa = saldo(store.db, n.kantong) + (t && t.kantong === n.kantong ? t.jumlah : 0);
      if (j === 'keluar' && n.jumlah > sisa && !await konfirmasi('Saldo tidak cukup', `Saldo ${KANTONG[n.kantong].nama} hanya ${rp(sisa)}. Setelah dicatat, saldonya menjadi minus.`, { ya: 'Tetap catat', bahaya: true })) throw new Error('Belum disimpan. Periksa kembali jumlah atau kantong dananya.');
      await kerjakan('simpan_transaksi', { p: { ...n, id: t?.id, jenis: j } }, 'Transaksi tersimpan.');
    } });
}
export default {
  render(sub = 'arus') {
    if (!['arus', 'kewajiban', 'tutup'].includes(sub)) sub = 'arus';
    return html`${kepala('Keuangan', 'Arus kas masuk dan keluar dari 4 kantong dana Blok C.', html`${bolehKeuangan() && sub === 'arus' && html`<button class="tombol tombol-hijau" data-act="masuk">${ikon('plus')}Pemasukan</button><button class="tombol tombol-utama" data-act="pengeluaran">${ikon('minus')}Pengeluaran</button>`}<button class="tombol tombol-garis" data-act="laporan" data-bulan="${bulan()}">${ikon('file-down')}Laporan PDF</button>`)}
      ${subTab('keuangan', sub, [['arus', 'Arus Kas'], ['kewajiban', 'Kewajiban Rutin'], ['tutup', 'Tutup Buku']])}${{ arus, kewajiban, tutup }[sub]()}`;
  },
  ubah: { bulan(x) { v.bulan = x; v.semua = false; app.gambar(); }, kantong(x) { v.kantong = x; app.gambar(); } },
  aksi: {
    masuk: () => formTransaksi(null, 'masuk'), pengeluaran: () => formTransaksi(null, 'keluar'), semua() { v.semua = true; app.gambar(); },
    ubahTransaksi: (b) => formTransaksi(store.db.transaksi.find((t) => t.id === b.dataset.id)),
    async hapusTransaksi(b) { const t = store.db.transaksi.find((x) => x.id === b.dataset.id); if (await konfirmasi('Hapus transaksi?', `"${t.keterangan}" sebesar ${rp(t.jumlah)} akan dihapus. Penghapusan tercatat di Riwayat Perubahan.`, { ya: 'Hapus', bahaya: true })) await kerjakan('hapus_transaksi', { p_id: t.id }, 'Transaksi dihapus.'); },
    laporan: (b) => pdfLaporanBulanan(store.db, b.dataset.bulan, hariIni()),
    bayarKewajiban(b) {
      const jenis = b.dataset.jenis, bl = bulan(), k = kewajibanBulan(store.db, bl).find((x) => x.jenis === jenis), s = store.db.settings, tanggal = { nama: 'tanggal', label: 'Tanggal bayar', tipe: 'date', wajib: 1, min: s.periode_mulai + '-01' };
      if (jenis === 'gaji') formulir({ judul: `Bayar Gaji Keamanan ${namaBulan(bl)}`, nilai: { tanggal: tanggalInput(), mode: 'paket' }, tombol: `Bayar ${rp(totalGaji(s))}`,
        fields: [tanggal, { nama: 'mode', label: 'Cara mencatat', tipe: 'select', opsi: [['paket', '1 baris (satu paket)'], ['pisah', 'Pisah per nama petugas']] }, ...Array.from({ length: s.jumlah_petugas }, (_, i) => ({ nama: 'p' + i, label: `Nama petugas ${i + 1}` }))],
        saatInput: (e, f) => { for (let i = 0; i < s.jumlah_petugas; i++) f.elements['p' + i].closest('.kolom').hidden = f.elements.mode.value !== 'pisah'; },
        simpan: (n) => kerjakan('bayar_kewajiban', { p_jenis: 'gaji', p_bulan: bl, p_tanggal: n.tanggal, p_nama: n.mode === 'pisah' ? Array.from({ length: s.jumlah_petugas }, (_, i) => n['p' + i]) : null }, `Gaji keamanan ${namaBulan(bl)} tercatat lunas.`) }).dispatchEvent(new Event('change'));
      else formulir({ judul: `${k.nama} — ${namaBulan(bl)}`, nilai: { tanggal: tanggalInput(), jumlah: k.nominal }, tombol: 'Tandai sudah disetor', fields: [tanggal, { nama: 'jumlah', label: 'Jumlah disetor', tipe: 'rupiah', wajib: 1, bantuan: 'Terisi otomatis dari titipan yang terkumpul. Ubah hanya jika setoran sebenarnya berbeda.' }],
        simpan: (n) => kerjakan('bayar_kewajiban', { p_jenis: jenis, p_bulan: bl, p_tanggal: n.tanggal, p_jumlah: n.jumlah }, `${k.nama} ${namaBulan(bl)} tercatat.`) });
    },
    async batalKewajiban(b) { if (await konfirmasi('Batalkan pembayaran?', 'Status kembali menjadi belum dibayar dan saldo dikembalikan. Pembatalan tercatat di Riwayat Perubahan.', { ya: 'Batalkan pembayaran', bahaya: true })) await kerjakan('batal_kewajiban', { p_id: b.dataset.id }, 'Pembayaran dibatalkan.'); },
    async tutupBuku(b) {
      const bl = b.dataset.bulan, belum = kewajibanBulan(store.db, bl).filter((k) => !k.bayar && k.nominal).map((k) => k.nama), berjalan = bl === bulanDari(hariIni());
      if (await konfirmasi(`Tutup buku ${namaBulan(bl)}?`, `${berjalan ? 'Bulan ini masih berjalan, jadi transaksi berikutnya tidak bisa dicatat sampai bulan depan. ' : ''}${belum.length ? `Belum dibayar: ${belum.join(', ')}. ` : ''}Setelah ditutup, transaksi bulan ini tidak bisa diubah.`, { ya: 'Tutup Buku' })) await kerjakan('tutup_buku', { p_bulan: bl }, `Buku ${namaBulan(bl)} ditutup.`);
    },
    bukaBuku: (b) => formulir({ judul: `Buka kembali ${namaBulan(b.dataset.bulan)}`, tombol: 'Buka buku', bahaya: true, fields: [{ nama: 'alasan', label: 'Alasan membuka buku', wajib: 1, lebar: 1, tipe: 'textarea', bantuan: 'Alasan ini tercatat permanen dan bisa dilihat warga.' }], simpan: (n) => kerjakan('buka_buku', { p_bulan: b.dataset.bulan, p_alasan: n.alasan }, 'Buku dibuka kembali.') }),
  },
};
