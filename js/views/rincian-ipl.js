// Kotak Transparansi Rincian IPL di halaman IPL, beserta form ubahnya (Admin & RT).
import { html, ikon, rp, tgl, angka, namaBulan, hariIniWIB, bulanDari } from '../lib/util.js?v=20261231-12';
import { dialog, kolom, gambarIkon } from '../lib/ui.js?v=20261231-12';
import { store, hariIni, bolehRincian } from '../data/store.js?v=20261231-12';
import { kerjakan, bulanKini } from '../lib/app.js?v=20261231-12';
import { BATAS_IPL, rincianPada, totalPos, jepitMulai } from '../lib/logic.js?v=20261231-12';
import { akhirDari } from '../lib/lawas.js?v=20261231-12';

const DANA = [['kas', 'Operasional & Keamanan'], ['sampah', 'Sampah'], ['rukem', 'Rukem']];
let buka = false;
// Selalu tertutup saat halaman IPL dibuka lagi; berpindah tab di dalam halaman IPL tidak menutupnya.
addEventListener('hashchange', () => { if (!/^#\/ipl(\/|$)/.test(location.hash)) buka = false; });

export function rincianIpl() {
  const db = store.db, r = rincianPada(db, bulanKini()), nanti = db.rincian_ipl.filter((x) => x.berlaku_mulai > bulanKini() && x !== r);
  const diubah = akhirDari([r, ...nanti].map((x) => x.updated_at).filter(Boolean).sort());
  return html`<section class="rincian ${buka && 'buka'}" aria-label="Rincian IPL">
    <button type="button" id="tombol-rincian" class="rincian-kepala" data-act="rincian" aria-expanded="${String(buka)}" aria-controls="isi-rincian">
      <span class="rincian-ikon">${ikon('receipt-text')}</span>
      <span class="rincian-judul">Rincian IPL: <b class="angka">${rp(totalPos(r.pos))} / bulan</b></span>
      <span class="rincian-sub">Berlaku mulai ${namaBulan(r.berlaku_mulai)}</span>
      <span class="rincian-tanda"><span class="t-buka">Lihat rincian <i aria-hidden="true">▼</i></span><span class="t-tutup">Tutup <i aria-hidden="true">▲</i></span></span>
    </button>
    <div class="rincian-lipat" id="isi-rincian"><div><div class="rincian-isi">
      <dl class="rincian-pos">${r.pos.map((p) => html`<div><dt>${p.nama}${p.keterangan && html`<small>${p.keterangan}</small>`}</dt><dd class="angka">${rp(p.nominal)}</dd></div>`)}
        <div class="rincian-total"><dt>Total per Bulan</dt><dd class="angka">${rp(totalPos(r.pos))}</dd></div></dl>
      ${nanti.map((x) => html`<p class="rincian-nanti"><b>Mulai ${namaBulan(x.berlaku_mulai)}: ${rp(totalPos(x.pos))} / bulan.</b> ${x.pos.map((p) => `${p.nama} ${rp(p.nominal)}`).join(', ')}.</p>`)}
      ${r.catatan && html`<p class="rincian-catatan">${r.catatan}</p>`}
      <div class="rincian-kaki"><small>${diubah && `Terakhir diperbarui: ${tgl(hariIniWIB(new Date(diubah)))}`}</small>${bolehRincian() && html`<button type="button" class="tombol tombol-kecil rincian-ubah" data-act="ubahRincian">${ikon('pencil')}Edit Rincian</button>`}</div>
    </div></div></div></section>`;
}

const baris = (p, i, n) => html`<fieldset class="pos-baris" data-pos><legend>Pos ${i + 1}</legend>
  <div class="pos-alat"><button type="button" class="tombol-ikon" data-act="naik" data-i="${i}" aria-label="Naikkan pos ${i + 1}" ${!i && html`disabled`}>${ikon('arrow-up')}</button><button type="button" class="tombol-ikon" data-act="turun" data-i="${i}" aria-label="Turunkan pos ${i + 1}" ${i === n - 1 && html`disabled`}>${ikon('arrow-down')}</button><button type="button" class="tombol-ikon hapus" data-act="buang" data-i="${i}" aria-label="Hapus pos ${i + 1}" ${n === 1 && html`disabled`}>${ikon('trash-2')}</button></div>
  <div class="kolom penuh"><label for="pos-nama-${i}">Nama pos <span class="text-red-700" aria-hidden="true">*</span></label><input id="pos-nama-${i}" class="isian" data-k="nama" maxlength="80" required autocomplete="off" value="${p.nama}"></div>
  <div class="kolom"><label for="pos-nominal-${i}">Nominal <span class="text-red-700" aria-hidden="true">*</span></label><div class="isian-rp"><span>Rp</span><input id="pos-nominal-${i}" class="isian" data-k="nominal" data-rupiah inputmode="numeric" maxlength="10" required autocomplete="off" value="${p.nominal ? p.nominal.toLocaleString('id-ID') : ''}"></div></div>
  <div class="kolom"><label for="pos-dana-${i}">Jenis iuran</label><select id="pos-dana-${i}" class="isian" data-k="kantong">${DANA.map(([k, l]) => html`<option value="${k}" ${k === p.kantong && html`selected`}>${l}</option>`)}</select></div>
  <div class="kolom penuh"><label for="pos-ket-${i}">Keterangan singkat (opsional)</label><input id="pos-ket-${i}" class="isian" data-k="keterangan" maxlength="200" autocomplete="off" value="${p.keterangan}"></div></fieldset>`;

function formRincian() {
  const db = store.db; if (!db.rincian_siap) throw new Error('Database belum diperbarui untuk fitur ini. Jalankan migrasi-rincian-ipl.sql di SQL Editor Supabase.');
  // Yang diubah selalu rincian terakhir, termasuk kenaikan yang belum mulai berlaku.
  const asal = akhirDari(db.rincian_ipl), lama = totalPos(asal.pos);
  const d = dialog({ judul: 'Edit Rincian IPL',
    isi: html`<div id="daftar-pos"></div><button type="button" class="tombol tombol-garis w-full" data-act="tambahPos">${ikon('plus')}Tambah Pos</button>
      <p class="catatan mt-4" id="total-pos" aria-live="polite"></p>
      <div class="form-grid mt-4">${kolom({ nama: 'berlaku_mulai', label: 'Berlaku mulai', tipe: 'month', wajib: 1, min: jepitMulai(BATAS_IPL, db), lebar: 1, bantuan: 'Untuk mengubah nominal, isi bulan ini atau sesudahnya. Tagihan bulan sebelumnya tetap memakai nominal lama.' }, asal.berlaku_mulai)}${kolom({ nama: 'catatan', label: 'Catatan / Dasar Kesepakatan', tipe: 'textarea', lebar: 1 }, asal.catatan)}</div><p class="galat" role="alert" hidden></p>`,
    kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Batal</button><button type="button" class="tombol tombol-utama" data-act="simpan">Simpan</button>`,
    saatInput: () => hitung(),
    aksi: {
      tambahPos() { gambar([...baca(), { nama: '', nominal: 0, keterangan: '', kantong: 'kas' }]); d.querySelector('[data-pos]:last-child [data-k=nama]').focus(); },
      naik(b) { geser(+b.dataset.i, -1); }, turun(b) { geser(+b.dataset.i, 1); },
      buang(b) { gambar(baca().filter((_, i) => i !== +b.dataset.i)); },
      async simpan() {
        const pos = baca(), g = d.querySelector('.galat'), bulan = d.querySelector('[name=berlaku_mulai]'), salah = (m, el) => { g.textContent = m; g.hidden = false; el?.focus(); g.scrollIntoView({ block: 'nearest' }); };
        g.hidden = true;
        for (const [i, p] of pos.entries()) { if (!p.nama) return salah(`Pos ${i + 1}: nama wajib diisi.`, d.querySelector(`#pos-nama-${i}`)); if (p.nominal < 1 || p.nominal > 10000000) return salah(`${p.nama}: nominal harus Rp1 sampai Rp10.000.000.`, d.querySelector(`#pos-nominal-${i}`)); }
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulan.value) || bulan.value < bulan.min) return salah(`Berlaku mulai: paling awal ${namaBulan(bulan.min)}.`, bulan);
        try { await kerjakan('simpan_rincian_ipl', { p: { asal: asal.berlaku_mulai, versi: asal.updated_at, berlaku_mulai: bulan.value, catatan: d.querySelector('[name=catatan]').value.trim(), pos } }, 'Rincian IPL tersimpan.'); d.close(); } catch (e) { salah(e.message); }
      },
    } });
  const wadah = d.querySelector('#daftar-pos');
  const baca = () => [...wadah.querySelectorAll('[data-pos]')].map((el) => { const x = (k) => el.querySelector(`[data-k=${k}]`).value.trim(); return { nama: x('nama'), nominal: angka(x('nominal')), keterangan: x('keterangan'), kantong: x('kantong') }; });
  const hitung = () => {
    const t = totalPos(baca()), b = d.querySelector('[name=berlaku_mulai]').value, sah = /^\d{4}-(0[1-9]|1[0-2])$/.test(b);
    d.querySelector('#total-pos').innerHTML = html`Total per bulan (otomatis)<b class="block text-2xl text-navy angka">${rp(t)}</b>${t !== lama && html`<span>Sebelumnya ${rp(lama)}.${sah && b >= bulanDari(hariIni()) ? ` Tagihan mulai ${namaBulan(b)} memakai nominal baru.` : ''}</span>`}`;
  };
  const gambar = (pos) => { wadah.innerHTML = html`${pos.map((p, i) => baris(p, i, pos.length))}`; gambarIkon(wadah); hitung(); };
  const geser = (i, n) => { const p = baca(); [p[i], p[i + n]] = [p[i + n], p[i]]; gambar(p); d.querySelector(`#pos-nama-${i + n}`).focus(); };
  gambar(asal.pos);
}

export const aksiRincian = {
  rincian(b) { buka = !buka; b.closest('.rincian').classList.toggle('buka', buka); b.setAttribute('aria-expanded', buka); },
  ubahRincian: () => formRincian(),
};
