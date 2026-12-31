import { html, ikon, alamat, nomorWA } from '../lib/util.js?v=20261231-11';
import { kepala, kosong, formulir, konfirmasi } from '../lib/ui.js?v=20261231-11';
import { store, adalahAdmin, tautanSiap } from '../data/store.js?v=20261231-11';
import { kerjakan } from '../lib/app.js?v=20261231-11';
import { KERANGKA, kelompokkan, rapiHp, tampilHp, rapiAlamat, hpAman } from '../lib/struktur.js?v=20261231-11';
import { pasangKontak } from '../lib/kontak.js?v=20261231-11';

// Bagian `struktur` dikirim server setelah migrasi-struktur-pengurus.sql dijalankan.
const siap = () => !!store.db.struktur, data = () => store.db.struktur || [];
const cari = (b) => data().find((x) => x.id === b.dataset.id);
const bandingkan = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Khusus Admin: tautannya, beserta nama dan status di Data Warga bila berbeda, supaya rumah yang berganti penghuni ketahuan. */
function tanda(x) {
  const w = x.warga_id && store.db.warga.find((y) => y.id === x.warga_id); if (!w) return '';
  return html`<p class="p-taut">${ikon('link', 'w-4 h-4')}<span>Tertaut ke Data Warga${!bandingkan(w.nama, x.nama) && html`: <b>${w.nama || 'tanpa nama'}</b>`}${w.status !== 'Aktif' && html` <span class="cap cap-emas">Rumah ${w.status}</span>`}</span></p>`;
}
const kartu = (x, i, n, admin) => html`<li class="kartu pengurus"><p class="p-jabatan">${x.jabatan}</p><h3>${x.nama}</h3>
  ${x.alamat && html`<p class="p-baris">${ikon('map-pin', 'w-4 h-4')}<span>${x.alamat}</span></p>`}${x.keterangan && html`<p class="p-ket">${x.keterangan}</p>`}
  ${x.no_hp && html`<div class="p-kontak"><p class="p-hp angka">${ikon('phone', 'w-4 h-4')}<span>${tampilHp(x.no_hp)}</span></p><a class="tombol tombol-hijau tombol-kecil" href="https://wa.me/${nomorWA(x.no_hp)}" target="_blank" rel="noopener" aria-label="Hubungi WA ${x.nama}">${ikon('message-circle')}Hubungi WA</a></div>`}
  ${admin && tanda(x)}${admin && html`<div class="p-aksi"><button type="button" class="tombol-ikon" id="naik-${x.id}" data-act="naik" data-id="${x.id}" aria-label="Naikkan urutan ${x.nama}" ${!i && html`disabled`}>${ikon('arrow-up')}</button><button type="button" class="tombol-ikon" id="turun-${x.id}" data-act="turun" data-id="${x.id}" aria-label="Turunkan urutan ${x.nama}" ${i === n - 1 && html`disabled`}>${ikon('arrow-down')}</button><button type="button" class="tombol-ikon ml-auto" data-act="ubah" data-id="${x.id}" aria-label="Edit ${x.nama}">${ikon('pencil')}</button><button type="button" class="tombol-ikon hapus" data-act="hapus" data-id="${x.id}" aria-label="Hapus ${x.nama}">${ikon('trash-2')}</button></div>`}</li>`;

const saran = (isian, label, daftar, nilai) => html`<div class="saran" role="group" aria-label="${label}">${daftar.map((s) => html`<button type="button" data-saran="${isian}" data-nilai="${s}" aria-pressed="${String(bandingkan(s, nilai))}">${s}</button>`)}</div>`;
const saranKelompok = (nilai) => saran('kelompok', 'Saran kelompok', [...new Set([...Object.keys(KERANGKA), ...kelompokkan(data()).map(([k]) => k)])], nilai);
/** Saran jabatan mengikuti kelompok: jabatan standar, ditambah yang sudah pernah dipakai di kelompok itu. */
function saranJabatan(kelompok, nilai) {
  const baku = Object.entries(KERANGKA).find(([k]) => bandingkan(k, kelompok))?.[1] || [], dipakai = data().filter((x) => bandingkan(x.kelompok, kelompok)).map((x) => x.jabatan);
  return saran('jabatan', 'Saran jabatan', [...new Set([...baku, ...dipakai])], nilai);
}
const KET_NAMA = 'Boleh dirapikan. Tautan dan Data Warga tidak berubah.', KET_ALAMAT = 'Boleh kosong atau di luar Blok C.', KET_HP = 'Nomor ini tampil untuk semua warga.';
const orang = [
  { nama: 'nama', label: 'Nama lengkap', wajib: 1, lebar: 1 },
  { nama: 'alamat', label: 'Alamat rumah (opsional)', contoh: 'mis. Blok C1 No. 11', bantuan: KET_ALAMAT },
  { nama: 'no_hp', label: 'Nomor HP / WA (opsional)', tipe: 'tel', contoh: '0812...', bantuan: KET_HP },
];
function form(x) {
  const taut = tautanSiap(), warga = store.db.warga, calon = warga.filter((w) => w.id === x?.warga_id || (w.status === 'Aktif' && w.nama));
  const nilai = { kelompok: 'Pengurus Inti', jabatan: '', ...x, sumber: (x ? x.warga_id : taut && calon.length) ? 'warga' : 'manual' };
  const d = formulir({ judul: x ? 'Edit pengurus' : 'Tambah pengurus', nilai, saatInput: () => segarkan(),
    fields: [
      taut && { nama: 'sumber', label: 'Sumber data', tipe: 'pilihan', opsi: [['warga', 'Dari Data Warga', 'Blok dan No. HP ikut otomatis'], ['manual', 'Isi manual', 'Bukan warga Blok C']] },
      taut && { nama: 'warga_id', label: 'Pilih warga', tipe: 'warga', wajib: 1, daftar: calon, kosong: 'Belum ada warga aktif di Data Warga. Pakai Isi manual.' },
      ...(taut ? orang.map((o) => o.nama === 'nama' ? { ...o, bantuan: KET_NAMA } : o) : []),
      { nama: 'kelompok', label: 'Kelompok', wajib: 1, lebar: 1 },
      { tipe: 'info', isi: html`<div data-wadah="kelompok">${saranKelompok(nilai.kelompok)}</div><p class="bantuan">Pilih saran atau ketik nama kelompok baru.</p>` },
      { nama: 'jabatan', label: 'Jabatan', wajib: 1, lebar: 1, contoh: 'mis. Ketua RT' },
      { tipe: 'info', isi: html`<div data-wadah="jabatan">${saranJabatan(nilai.kelompok, nilai.jabatan)}</div><p class="bantuan">Pilih saran atau ketik jabatan atau seksi lain.</p>` },
      ...(taut ? [] : orang),
      { nama: 'keterangan', label: 'Keterangan / tugas singkat (opsional)', tipe: 'textarea', lebar: 1 },
    ].filter(Boolean),
    simpan({ sumber, warga_id, ...n }, kode) {
      // Selama tertaut, alamat dan nomor diambil server dari Data Warga; yang tampil di formulir hanya pratinjau.
      const w = taut && sumber === 'warga' && terpilih(); if (taut && sumber === 'warga' && !w) throw new Error('Pilih warganya dulu, atau pakai Isi manual.');
      return kerjakan('simpan_struktur_pengurus', { p: { ...n, ...(w ? { alamat: '', no_hp: '' } : { alamat: rapiAlamat(n.alamat), no_hp: rapiHp(n.no_hp) }), warga_id: taut ? w?.id || null : undefined, id: x?.id, client_request_id: x ? undefined : kode } }, 'Data pengurus tersimpan.');
    } });
  const f = d.querySelector('form'), isi = f.elements; pasangKontak(d);
  const terpilih = () => warga.find((w) => w.id === f.querySelector('[name=warga_id]:checked')?.value), ket = (n, teks) => { f.querySelector(`#f-${n}-b`).textContent = teks; };
  let ketikan = { alamat: nilai.alamat || '', no_hp: nilai.no_hp || '' }, tertaut = false;
  /** Menyesuaikan formulir dengan sumbernya. Isian manual disimpan dulu, jadi kembali utuh saat pilihannya dibalik. */
  function pasangSumber() {
    const ya = isi.sumber.value === 'warga', w = ya && terpilih();
    if (ya && !tertaut) ketikan = { alamat: isi.alamat.value, no_hp: isi.no_hp.value };
    for (const r of f.querySelectorAll('[name=warga_id]')) r.required = ya;
    f.querySelector('.pilih-warga, .kolom.penuh > .catatan').closest('.kolom').hidden = !ya; f.classList.toggle('tertaut', ya); isi.alamat.readOnly = isi.no_hp.readOnly = ya;
    if (ya) { const hp = hpAman(w?.no_hp); isi.alamat.value = w?.no_rumah ? alamat(w.no_rumah) : ''; isi.no_hp.value = hp;
      ket('alamat', w && !w.no_rumah ? 'Alamat belum diisi di Data Warga.' : 'Otomatis mengikuti Data Warga.');
      ket('no_hp', !w || hp ? 'Otomatis mengikuti Data Warga, dan tampil untuk semua warga.' : w.no_hp ? 'Nomor di Data Warga bukan nomor HP yang valid. Perbaiki di sana.' : 'No. HP belum diisi di Data Warga.');
    } else if (tertaut) { isi.alamat.value = ketikan.alamat; isi.no_hp.value = ketikan.no_hp; }
    ket('nama', ya ? KET_NAMA : ''); if (!ya) { ket('alamat', KET_ALAMAT); ket('no_hp', KET_HP); }
    tertaut = ya;
  }
  if (taut) {
    pasangSumber(); const kini = f.querySelector('[name=warga_id]:checked')?.closest('label'); if (kini) kini.parentElement.scrollTop = kini.offsetTop - kini.parentElement.offsetTop;
    f.addEventListener('change', (e) => { const n = e.target.name, w = terpilih(); if (n === 'warga_id') isi.nama.value = w?.nama || '';
      // Pengurus baru: nama warga yang belum dirapikan tidak terbawa ke isian manual, dan kembali saat pilihannya dibalik.
      if (n === 'sumber' && !x && w) { if (isi.sumber.value === 'manual' && isi.nama.value === w.nama) isi.nama.value = ''; else if (isi.sumber.value === 'warga' && !isi.nama.value) isi.nama.value = w.nama; }
      if (n === 'sumber' || n === 'warga_id') pasangSumber(); });
  }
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
