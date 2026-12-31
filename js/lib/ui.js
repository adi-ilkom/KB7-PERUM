// Komponen antarmuka bersama: ikon, toast, dialog, formulir.
import { html, esc, ikon, angka, alamat, labelAlamat, namaBulan, tgl } from './util.js?v=20261231-11';
import { akhirDari, lengkapiDialog } from './lawas.js?v=20261231-11';

export const gambarIkon = (akar = document) => window.lucide?.createIcons({ root: akar, attrs: { 'stroke-width': 1.9 } });

export function toast(pesan, jenis = 'ok', aksi) {
  const el = document.createElement('div');
  el.className = `toast toast-${jenis}`; el.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
  el.innerHTML = html`${ikon(jenis === 'galat' ? 'circle-alert' : 'circle-check')}<span>${pesan}</span>${aksi && html`<button type="button">${aksi.label}</button>`}`;
  el.querySelector('button')?.addEventListener('click', () => { el.remove(); aksi.klik(); });
  const wadah = document.getElementById('toast');
  // Dialog modal berada di top layer, jadi wadah toast dipindah ke dalamnya bila terbuka.
  (akhirDari([...document.querySelectorAll('dialog[open]')]) || document.body).append(wadah);
  while (wadah.children.length > 2) wadah.firstChild.remove();
  wadah.append(el); gambarIkon(el); setTimeout(() => el.remove(), aksi ? 9000 : 4500);
}

/** Dialog. `aksi` = peta data-act -> fungsi(el, dialog). Mengembalikan elemen dialog. */
export function dialog({ judul, isi, kaki, lebar = '', aksi = {}, saatInput, saatTutup }) {
  const d = document.createElement('dialog'); d.className = `dialog ${lebar}`; d.setAttribute('aria-label', judul);
  d.innerHTML = html`<div class="dialog-kepala"><h2>${judul}</h2><button type="button" class="tombol-ikon" data-tutup aria-label="Tutup">${ikon('x')}</button></div><div class="dialog-isi">${isi}</div>${kaki && html`<div class="dialog-kaki">${kaki}</div>`}`;
  document.body.append(d);
  d.addEventListener('click', async (e) => {
    if (e.target === d || e.target.closest('[data-tutup]')) return d.close();
    const b = e.target.closest('[data-act]'); if (!b || !aksi[b.dataset.act]) return;
    e.stopPropagation(); await sibuk(b, () => aksi[b.dataset.act](b, d));
  });
  if (saatInput) { d.addEventListener('input', (e) => saatInput(e, d)); d.addEventListener('change', (e) => saatInput(e, d)); }
  d.addEventListener('close', () => { const t = document.getElementById('toast'); if (d.contains(t)) document.body.append(t); d.remove(); saatTutup?.(); });
  // Dialog mengembalikan fokus saat ditutup. Di iPhone itu membuka lagi menu <select> yang terakhir dipakai, jadi dilepas dulu.
  if (document.activeElement?.matches('select')) document.activeElement.blur();
  lengkapiDialog(d).showModal(); gambarIkon(d); return d;
}
/** Kunci tombol selama proses berjalan dan tampilkan galat sebagai toast. */
export async function sibuk(tombol, kerja) {
  if (tombol.disabled) return; const bisa = 'disabled' in tombol;
  if (bisa) tombol.disabled = true; tombol.setAttribute('aria-busy', 'true');
  try { return await kerja(); } catch (e) { console.error(e); toast(e.message || 'Terjadi kesalahan.', 'galat'); } finally { if (bisa) tombol.disabled = false; tombol.removeAttribute('aria-busy'); }
}
export const konfirmasi = (judul, pesan, { ya = 'Lanjutkan', bahaya = false } = {}) => new Promise((ok) => {
  let hasil = false;
  dialog({ judul, lebar: 'dialog-kecil', isi: html`<p class="text-slate-700">${pesan}</p>`,
    kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Batal</button><button type="button" class="tombol ${bahaya ? 'tombol-bahaya' : 'tombol-utama'}" data-act="ya">${ya}</button>`,
    aksi: { ya: (_, d) => { hasil = true; d.close(); } }, saatTutup: () => ok(hasil) });
});

/** Penanda rumah kontrak. Milik Sendiri sengaja tanpa penanda. */
export const adalahKontrak = (w) => w.status_hunian === 'kontrak';
export const capKontrak = (w) => adalahKontrak(w) && html`<span class="cap cap-kontrak">Kontrak</span>`;

/** Satu kolom isian. tipe: text|date|month|rupiah|angka|pin|password|select|textarea|cek|pilihan|warga|info */
export function kolom(f, v) {
  if (f.tipe === 'info') return html`<div class="kolom penuh">${f.isi}</div>`;
  const id = 'f-' + f.nama, nilai = v ?? f.nilai ?? '', umum = html`id="${id}" name="${f.nama}" ${f.wajib && html`required`} ${f.kunci && html`disabled`}`;
  if (f.tipe === 'cek') return html`<label class="kolom cek ${f.lebar && 'penuh'}"><input type="checkbox" class="${f.sakelar && 'sakelar'}" ${f.sakelar && html`role="switch"`} ${umum} ${nilai && html`checked`}><span>${f.label}${f.bantuan && html`<small class="bantuan block !mt-0 font-medium">${f.bantuan}</small>`}</span></label>`;
  if (f.tipe === 'pilihan') return html`<div class="kolom penuh" role="radiogroup" aria-label="${f.label}"><p class="judul-kolom">${f.label}</p><div class="pil-kategori">${f.opsi.map(([k, l, ket]) => html`<label><input type="radio" name="${f.nama}" value="${k}" data-label="${f.label}" ${k === nilai && html`checked`}><span><b>${l}</b><small>${ket}</small></span></label>`)}</div></div>`;
  if (f.tipe === 'warga') return html`<div class="kolom penuh" role="radiogroup" aria-label="${f.label}"><label for="${id}">${f.label}${f.wajib && html` <span class="text-red-700" aria-hidden="true">*</span>`}</label>${f.daftar.length ? html`<input id="${id}" type="search" class="isian" placeholder="Cari nama atau alamat" autocomplete="off" data-saring-warga><div class="pilih-warga">${!f.wajib && html`<label data-teks=""><input type="radio" name="${f.nama}" value="" ${!nilai && html`checked`}><span>Tidak dihubungkan</span></label>`}${f.daftar.map((w) => html`<label data-teks="${w.nama} ${w.no_rumah && `${alamat(w.no_rumah)} ${w.no_rumah}`}"><input type="radio" name="${f.nama}" value="${w.id}" data-label="${f.label}" ${f.wajib && html`required`} ${w.id === nilai && html`checked`}><span><b>${w.nama}</b><small>${labelAlamat(w.no_rumah)}</small></span></label>`)}<p class="bantuan px-3 pb-2" hidden>Tidak ada yang cocok.</p></div>` : html`<p class="catatan">${f.kosong}</p>`}${f.bantuan && f.daftar.length > 0 && html`<p class="bantuan">${f.bantuan}</p>`}</div>`;
  let el;
  if (f.tipe === 'select') el = html`<select class="isian" ${umum}>${f.opsi.map((o) => { const [k, l] = Array.isArray(o) ? o : [o, o]; return html`<option value="${k}" ${String(k) === String(nilai) && html`selected`}>${l}</option>`; })}</select>`;
  else if (f.tipe === 'textarea') el = html`<textarea class="isian" rows="3" ${umum} placeholder="${f.contoh}">${nilai}</textarea>`;
  else if (f.tipe === 'rupiah') el = html`<div class="isian-rp"><span>Rp</span><input class="isian" inputmode="numeric" autocomplete="off" data-rupiah value="${nilai === '' ? '' : Number(nilai).toLocaleString('id-ID')}" ${umum}></div>`;
  else el = html`<input class="isian" type="${{ angka: 'number', pin: 'text' }[f.tipe] || f.tipe || 'text'}" value="${nilai}" placeholder="${f.contoh}" ${umum}
    ${f.tipe === 'pin' && html`inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off"`} ${f.tipe === 'password' && html`autocomplete="new-password" minlength="8"`}
    ${f.kapital && html`autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off"`} ${f.tipe === 'month' && html`pattern="[0-9]{4}-(0[1-9]|1[0-2])"`} ${f.min != null && html`min="${f.min}"`} ${f.maks != null && html`max="${f.maks}"`} ${f.daftar && html`list="${id}-l" autocomplete="off"`}>${f.daftar && html`<datalist id="${id}-l">${f.daftar.map((x) => html`<option value="${x}">`)}</datalist>`}`;
  return html`<div class="kolom ${f.lebar && 'penuh'}"><label for="${id}">${f.label}${f.wajib && html` <span class="text-red-700" aria-hidden="true">*</span>`}</label>${el}${f.bantuan && html`<p class="bantuan" id="${id}-b">${f.bantuan}</p>`}</div>`;
}
export function bacaForm(form, fields) {
  const o = {};
  for (const f of fields) { const el = form.elements[f.nama]; if (el) o[f.nama] = f.tipe === 'cek' ? el.checked : f.tipe === 'rupiah' || f.tipe === 'angka' ? angka(el.value) : el.value.trim(); }
  return o;
}
/** Kode unik satu formulir. Dikirim ulang apa adanya saat tombol simpan ditekan lagi, sehingga server mengenali kiriman kembar. */
const kodeKirim = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b, i) => (i === 6 ? b & 15 | 64 : i === 8 ? b & 63 | 128 : b).toString(16).padStart(2, '0') + ([3, 5, 7, 9].includes(i) ? '-' : '')).join('');
const MAKS_RUPIAH = 2e9;
/** Dialog formulir. simpan(nilai, kode) melempar Error bila gagal; galat tampil di dalam form. */
export function formulir({ judul, fields, nilai = {}, simpan, tombol = 'Simpan', pengantar, saatInput, bahaya }) {
  const d = dialog({ judul, saatInput: saatInput && ((e) => saatInput(e, d.querySelector('form'))),
    isi: html`${pengantar}<form id="form-dialog" class="form-grid" novalidate>${fields.map((f) => kolom(f, nilai[f.nama]))}</form><p class="galat" role="alert" hidden></p>`,
    kaki: html`<button type="button" class="tombol tombol-garis" data-tutup>Batal</button><button type="submit" form="form-dialog" class="tombol ${bahaya ? 'tombol-bahaya' : 'tombol-utama'}">${tombol}</button>` });
  const kode = kodeKirim(), form = d.querySelector('form'), galat = d.querySelector('.galat'), kirim = d.querySelector('[type=submit]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (kirim.disabled) return; galat.hidden = true;
    const salah = [...form.elements].find((el) => !el.checkValidity());
    if (salah) { galat.textContent = `${form.querySelector(`label[for="${salah.id}"]`)?.textContent.replace('*', '').trim() || salah.dataset.label || 'Isian'}: ${salah.validity.valueMissing ? 'wajib diisi.' : salah.validity.rangeUnderflow && salah.type === 'month' ? `paling awal ${namaBulan(salah.min)}.` : salah.validity.rangeUnderflow && salah.type === 'date' ? `paling awal ${tgl(salah.min)}.` : salah.validity.rangeOverflow && salah.type === 'date' ? `paling lambat ${tgl(salah.max)}.` : 'format belum sesuai.'}`; galat.hidden = false; salah.focus(); return; }
    const besar = [...form.querySelectorAll('[data-rupiah]')].find((el) => angka(el.value) > MAKS_RUPIAH);
    if (besar) { galat.textContent = `${form.querySelector(`label[for="${besar.id}"]`)?.textContent.replace('*', '').trim() || 'Nominal'}: paling besar Rp2.000.000.000.`; galat.hidden = false; besar.focus(); return; }
    kirim.disabled = true; kirim.setAttribute('aria-busy', 'true');
    try { await simpan(bacaForm(form, fields), kode); d.close(); } catch (err) { galat.textContent = err.message; galat.hidden = false; } finally { kirim.disabled = false; kirim.removeAttribute('aria-busy'); }
  });
  return d;
}
document.addEventListener('input', (e) => { if (e.target.matches?.('[data-rupiah]')) { const v = e.target.value.replace(/\D/g, ''); e.target.value = v && Number(v).toLocaleString('id-ID'); } });
document.addEventListener('input', (e) => {
  if (!e.target.matches?.('[data-saring-warga]')) return;
  const rapat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, ''), q = rapat(e.target.value), wadah = e.target.nextElementSibling; let n = 0;
  for (const l of wadah.querySelectorAll('label')) { l.hidden = !!q && !rapat(l.dataset.teks).includes(q); if (!l.hidden) n++; }
  wadah.querySelector('p').hidden = n > 0;
});

// Potongan tampilan kecil
export const kosong = (ik, judul, ket, tombol) => html`<div class="kosong">${ikon(ik, 'w-8 h-8')}<p class="font-semibold text-slate-700">${judul}</p>${ket && html`<p>${ket}</p>`}${tombol}</div>`;
export const subTab = (dasar, aktif, daftar) => html`<nav class="subtab" aria-label="Bagian">${daftar.map(([k, l, n]) => html`<a href="#/${dasar}/${k}" ${k === aktif && html`aria-current="page"`}>${l}${n ? html` <span class="hitungan">${n}</span>` : ''}</a>`)}</nav>`;
export const kepala = (judul, ket, aksi) => html`<div class="kepala-hal"><div><h1>${judul}</h1>${ket && html`<p>${ket}</p>`}</div>${aksi && html`<div class="aksi-hal">${aksi}</div>`}</div>`;
/** Kotak cari warga; perubahan masuk ke `ubah.cari` halaman. */
export const cariKotak = (id, nilai) => html`<input id="${id}" type="search" class="isian kotak-cari" placeholder="Cari nama atau alamat" aria-label="Cari warga" data-ketik="cari" value="${nilai}">`;
// Tampil sebagai pilihan aktif bila sedang menyaring; pilihan "Semua" (nilai kosong) tetap netral.
export const pilih = (id, act, nilai, opsi, label) => html`<select id="${id}" class="isian isian-kecil ${String(nilai ?? '') && 'isian-aktif'}" data-ubah="${act}" aria-label="${label}">${opsi.map(([k, l]) => html`<option value="${k}" ${String(k) === String(nilai) && html`selected`}>${l}</option>`)}</select>`;
export { esc };
