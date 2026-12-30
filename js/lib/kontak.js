// Bantuan mengisi nomor HP di formulir pengurus: tombol Dari Kontak dan saran dari Data Warga (alamat rumah dan nomor HP).
// Kolom Nama tidak pernah diubah.
import { html, ikon, alamat, labelAlamat, kunciRumah } from './util.js?v=20261230-16';
import { gambarIkon } from './ui.js?v=20261230-16';
import { rapiHp, tampilHp } from './struktur.js?v=20261230-16';

/** Nomor apa pun menjadi 08...; '' bila kosong atau bukan nomor HP Indonesia. */
const rapi = (v) => { try { return rapiHp(String(v || '').replace(/^\D*00/, '')); } catch (e) { return ''; } };

/** Contact Picker API: praktis hanya Chrome di Android. */
async function adaKontak() {
  try {
    if (!('contacts' in navigator) || typeof navigator.contacts.select !== 'function' || !('ContactsManager' in window)) return false;
    return typeof navigator.contacts.getProperties !== 'function' || (await navigator.contacts.getProperties()).includes('tel');
  } catch (e) { return false; }
}

const isi = (input, nilai) => { input.value = nilai; input.dispatchEvent(new Event('input', { bubbles: true })); };
/** Fokus ke kolomnya, bukan ke isiannya, supaya papan ketik HP tidak terbuka. */
const fokusKolom = (input) => { const k = input.closest('.kolom'); k.tabIndex = -1; k.focus(); };
const isiNomor = (input, nomor) => { isi(input, nomor); fokusKolom(input); };

/** Pasang tombol Dari Kontak di bawah isian no_hp. Browser tanpa dukungan tidak mendapat elemen apa pun. */
export async function pasangKontak(d) {
  const input = d.querySelector('[name=no_hp]');
  if (!input || !await adaKontak() || !d.isConnected) return;
  const el = document.createElement('div'); el.className = 'dari-kontak';
  el.innerHTML = html`<button type="button" class="tombol tombol-garis tombol-kecil">${ikon('book-user', 'w-4 h-4')}Dari Kontak</button><div class="kontak-hasil" role="status"></div>`;
  input.insertAdjacentElement('afterend', el); gambarIkon(el);
  const tombol = el.querySelector('button'), hasil = el.querySelector('.kontak-hasil'), pesan = (t) => { hasil.innerHTML = html`<p class="bantuan">${t}</p>`; };
  input.addEventListener('input', () => { hasil.innerHTML = ''; });
  hasil.addEventListener('click', (e) => { const b = e.target.closest('[data-nomor]'); if (b) isiNomor(input, b.dataset.nomor); });
  tombol.addEventListener('click', async () => {
    if (tombol.disabled) return; tombol.disabled = true;
    try {
      const pilihan = await navigator.contacts.select(['tel'], { multiple: false });
      if (!pilihan || !pilihan.length) return;
      const mentah = (pilihan[0].tel || []).filter((t) => /\d/.test(t)), nomor = [...new Set(mentah.map(rapi).filter(Boolean))];
      if (nomor.length === 1) isiNomor(input, nomor[0]);
      else if (nomor.length) hasil.innerHTML = html`<p class="bantuan">Kontak ini punya ${nomor.length} nomor. Pilih salah satu:</p><div class="saran">${nomor.map((n) => html`<button type="button" class="angka" data-nomor="${n}">${tampilHp(n)}</button>`)}</div>`;
      else pesan(mentah.length ? 'Nomor di kontak ini bukan nomor HP Indonesia. Silakan ketik nomornya.' : 'Kontak ini tidak punya nomor telepon. Pilih kontak lain atau ketik nomornya.');
    } catch (e) {
      if (e.name !== 'AbortError') pesan('Daftar kontak tidak bisa dibuka. Silakan ketik nomornya.');
    } finally { tombol.disabled = false; }
  });
}

/** Saran alamat dan nomor dari Data Warga saat Nama diketik; `warga` adalah data yang sudah dimuat portal. */
export function pasangSaranWarga(d, warga) {
  const [nama, rumah, input] = ['nama', 'alamat', 'no_hp'].map((n) => d.querySelector(`[name=${n}]`)), kecil = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const daftar = warga.map((w) => ({ nama: w.nama, kunci: kecil(w.nama), rumah: String(w.no_rumah || '').trim(), hp: rapi(w.no_hp) })).filter((w) => w.kunci && (w.rumah || w.hp));
  const el = document.createElement('div'); el.className = 'saran-warga'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Saran dari Data Warga'); el.hidden = true;
  nama.insertAdjacentElement('afterend', el);
  let tampil = [];
  const tutup = () => { el.hidden = true; el.innerHTML = ''; };
  nama.addEventListener('input', () => {
    const q = kecil(nama.value), hpKini = rapi(input.value), rumahKini = kunciRumah(rumah.value);
    // Yang namanya diawali ketikan didahulukan; warga yang semua datanya sudah terisi tidak ditawarkan lagi.
    const baru = (w) => (w.hp && w.hp !== hpKini) || (w.rumah && kunciRumah(w.rumah) !== rumahKini);
    const cocok = q.length < 2 ? [] : daftar.filter((w) => w.kunci.includes(q) && baru(w)), awal = cocok.filter((w) => w.kunci.startsWith(q));
    tampil = awal.concat(cocok.filter((w) => !w.kunci.startsWith(q))).slice(0, 5);
    if (!tampil.length) return tutup();
    el.innerHTML = html`<p class="bantuan">Dari Data Warga (opsional), mengisi alamat dan nomor HP:</p><ul>${tampil.map((w, i) => html`<li><span><b>${w.nama}</b> · ${labelAlamat(w.rumah)} · ${w.hp ? html`<span class="angka">${tampilHp(w.hp)}</span>` : 'Nomor HP belum diisi'}</span><button type="button" class="tombol tombol-garis tombol-kecil" data-urut="${i}" aria-label="Pakai data ini: ${w.nama}, ${alamat(w.rumah)}">Pakai data ini</button></li>`)}</ul>`;
    el.hidden = false;
  });
  // Nomor yang diisi dengan cara apa pun menutup saran.
  input.addEventListener('input', tutup);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-urut]'); if (!b) return;
    // Data warga yang kosong dilewati, jadi isian yang sudah diketik tidak terhapus.
    const w = tampil[+b.dataset.urut];
    if (w.rumah) isi(rumah, alamat(w.rumah));
    if (w.hp) isi(input, w.hp);
    tutup(); fokusKolom(w.rumah ? rumah : input);
  });
}
