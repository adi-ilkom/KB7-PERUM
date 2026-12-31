// Bantuan mengisi nomor HP di formulir pengurus: tombol Dari Kontak.
// Kolom Nama tidak pernah diubah.
import { html, ikon } from './util.js?v=20261231-10';
import { gambarIkon } from './ui.js?v=20261231-10';
import { rapiHp, tampilHp } from './struktur.js?v=20261231-10';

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
