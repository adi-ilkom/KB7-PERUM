// Pembantu umum: templat aman-XSS, format angka/tanggal, YouTube, WhatsApp.
import { akhirDari } from './lawas.js?v=20261230-14';
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const PETA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => PETA[c]);
const sisip = (v) => v == null || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(sisip).join('') : esc(v);
/** Templat HTML: semua nilai di-escape otomatis kecuali hasil html`` lain. */
export const html = (st, ...v) => new Html(st.reduce((a, s, i) => a + sisip(v[i - 1]) + s));
export const ikon = (nama, kelas = 'w-5 h-5') => html`<i data-lucide="${nama}" class="${kelas}" aria-hidden="true"></i>`;

export const rp = (n) => (n < 0 ? '-Rp' : 'Rp') + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
export const angka = (s) => Number(String(s ?? '').replace(/\D/g, '')) || 0;

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const dua = (n) => String(n).padStart(2, '0');

// Tanggal selalu string 'YYYY-MM-DD' dan dihitung di UTC agar bebas masalah zona waktu.
const utc = (t) => { const [y, m, d] = t.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d || 1)); };
const iso = (d) => d.toISOString().slice(0, 10);
export const tambahHari = (t, n) => { const d = utc(t); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const selisihHari = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
export const hariKe = (t) => utc(t).getUTCDay();
export const tambahBulan = (b, n) => { const [y, m] = b.split('-').map(Number); const i = y * 12 + m - 1 + n; return `${Math.floor(i / 12)}-${dua(i % 12 + 1)}`; };
export const akhirBulan = (b) => tambahHari(tambahBulan(b, 1) + '-01', -1);
export const bulanDari = (t) => t.slice(0, 7);
// Jam portal: jam perangkat + selisih ke jam server (diatur store.js), atau jam simulasi Mode Uji Coba.
let selisih = 0;
export const aturSelisih = (ms) => { selisih = ms; };
export const selisihJam = () => selisih;
// Jam HP yang diubah selagi portal terbuka terlihat dari selisihnya dengan jam monoton browser.
let jangkar = [Date.now(), performance.now()];
/** Benar sekali tiap jam perangkat melompat lebih dari 5 detik (diubah pengguna, atau HP baru bangun dari tidur). */
export function jamMelompat() {
  const a = [Date.now(), performance.now()], beda = Math.abs((a[0] - jangkar[0]) - (a[1] - jangkar[1])); jangkar = a; return beda > 5000;
}
export const kini = () => new Date(Date.now() + selisih);
const JAM = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
/** Jam WIB 'HH:MM:SS'. */
export const pukulWIB = (d = kini()) => JAM.format(d);
/** 'Minggu, 27 Des 2026 pukul 01:35 WIB' */
export const waktuCatat = (w) => { const d = new Date(w), t = hariIniWIB(d); return `${HARI[hariKe(t)]}, ${tglPendek(t)} pukul ${pukulWIB(d).slice(0, 5)} WIB`; };
export const hariIniWIB = (d = kini()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
export const namaBulan = (b) => { const [y, m] = b.split('-'); return `${BULAN[m - 1]} ${y}`; };
export const bulanPendek = (b) => { const [y, m] = b.split('-'); return `${BULAN_PENDEK[m - 1]} ${y}`; };
export const tgl = (t) => { if (!t) return '-'; const [y, m, d] = t.slice(0, 10).split('-'); return `${+d} ${BULAN[m - 1]} ${y}`; };
export const tglPendek = (t) => { if (!t) return '-'; const [y, m, d] = t.slice(0, 10).split('-'); return `${+d} ${BULAN_PENDEK[m - 1]} ${y}`; };
export const tglHari = (t) => `${HARI[hariKe(t)]}, ${tgl(t)}`;
/** Cap waktu sistem: '14 Jan 2027, 16.20 WIB' */
export const capWaktu = (w) => { const d = new Date(w); return `${tglPendek(hariIniWIB(d))}, ${pukulWIB(d).slice(0, 5).replace(':', '.')} WIB`; };
/** 'Kamis, 14 Jan 2027' */
export const tglHariPendek = (t) => `${HARI[hariKe(t)]}, ${tglPendek(t)}`;
export const waktuWIB = (w) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(w)) + ' WIB';
/** Rangkum daftar bulan: ['2027-01','2027-02','2027-03'] -> 'Jan–Mar 2027' */
export function rangkumBulan(daftar) {
  const u = [...daftar].sort(); const grup = [];
  for (const b of u) { const g = akhirDari(grup); if (g && tambahBulan(akhirDari(g), 1) === b) g.push(b); else grup.push([b]); }
  return grup.map((g) => g.length === 1 ? bulanPendek(g[0]) : g[0].slice(0, 4) === akhirDari(g).slice(0, 4)
    ? `${BULAN_PENDEK[g[0].slice(5) - 1]}–${bulanPendek(akhirDari(g))}` : `${bulanPendek(g[0])} – ${bulanPendek(akhirDari(g))}`).join(', ');
}

/** ID video dari semua bentuk link YouTube, atau null bila bukan link YouTube. */
export function idYoutube(link) {
  let u; try { u = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : 'https://' + link.trim()); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const p = u.pathname.split('/');
    id = p[1] === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed', 'v'].includes(p[1]) ? p[2] : null;
  }
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}

export const nomorWA = (n) => { const d = String(n || '').replace(/\D/g, ''); return d.startsWith('0') ? '62' + d.slice(1) : d.startsWith('8') ? '62' + d : d; };
export const linkWA = (n, pesan) => `https://wa.me/${nomorWA(n)}?text=${encodeURIComponent(pesan)}`;

// ---------- Alamat rumah: disimpan 'C1/11', ditampilkan 'Blok C1 No. 11' ----------
// Aturan yang sama ada di privat.rapi_rumah (supabase/schema.sql); ubah keduanya bersamaan.
const POLA_RUMAH = /^(?:BLOK[\s.:]*)?([A-Z]{1,3})\s?(\d*)\s*(?:[/\-.,\s]+(?:NO(?:MOR)?[\s.:]*)?|NO(?:MOR)?[\s.:]*)(\d+)\s?([A-Z]?)((?:-\d+[A-Z]?)?)$/;
const tanpaNol = (s) => s.replace(/(^|-)0+(?=\d)/g, '$1');
/** Pecah 'BLOKC1NO11', 'C1/11', 'C1-11', dst. menjadi { blok, nomor }; null bila tidak dikenali. */
export function uraiRumah(v) {
  const m = String(v ?? '').trim().toUpperCase().match(POLA_RUMAH);
  return !m || m[1] === 'NO' ? null : { blok: m[1] + tanpaNol(m[2]), nomor: tanpaNol(m[3] + m[4] + m[5]) };
}
export const kunciRumah = (v) => { const r = uraiRumah(v); return r ? `${r.blok}/${r.nomor}` : String(v ?? '').trim().toUpperCase(); };
export const alamat = (v) => { const r = uraiRumah(v); return r ? `Blok ${r.blok} No. ${r.nomor}` : String(v ?? '') || 'Alamat belum diisi'; };
// Alamat boleh kosong dan dilengkapi bertahap; pembantu berikut menjaga tampilannya tetap bersih.
export const labelAlamat = (v) => v ? html`${alamat(v)}` : html`<span class="tanpa-alamat">${alamat(v)}</span>`;
/** 'Blok C1 No. 11', atau namanya bila alamat masih kosong. */
export const sebutWarga = (w) => w.no_rumah ? alamat(w.no_rumah) : w.nama || alamat('');
/** 'Blok C1 No. 11 Nama', atau 'Nama' saja. */
export const alamatNama = (v, nama, pisah = ' ') => v ? `${alamat(v)}${pisah}${nama}` : nama;
/** 'Nama (C1/11)', atau 'Nama' saja. */
export const namaRumah = (nama, v) => { const r = uraiRumah(v); return r ? `${nama} (${r.blok}/${r.nomor})` : nama; };
export const rapiBlok = (v) => String(v ?? '').toUpperCase().replace(/BLOK/g, '').replace(/[\s.:/-]/g, '');
export const rapiNomor = (v) => String(v ?? '').toUpperCase().replace(/NO(MOR)?/g, '').replace(/[\s.:/]/g, '');
const banding = (a, b) => a.localeCompare(b, 'id', { numeric: true });
export function urutRumah(a, b) {
  // Yang alamatnya belum diisi di bawah, urut abjad nama.
  const x = uraiRumah(a.no_rumah), y = uraiRumah(b.no_rumah);
  if (!x || !y) return !x - !y || !a.no_rumah - !b.no_rumah || banding(a.no_rumah || a.nama, b.no_rumah || b.nama);
  return banding(x.blok, y.blok) || banding(x.nomor, y.nomor);
}
/** Pencarian warga menurut nama atau alamat dalam bentuk apa pun ('c1/11', 'C1 11', 'blok c1 no 11'). */
export function cocokWarga(w, cari) {
  const rapat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, ''), q = cari.trim().toLowerCase(); if (!q) return true;
  return w.nama.toLowerCase().includes(q) || !!w.no_rumah && (rapat(alamat(w.no_rumah)).includes(rapat(q) || '~') || rapat(kunciRumah(w.no_rumah)).includes(rapat(q) || '~'));
}

export function unduhBlob(blob, nama) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function salin(teks) {
  try { await navigator.clipboard.writeText(teks); } catch {
    const t = document.createElement('textarea'); t.value = teks; t.style.position = 'fixed'; t.style.opacity = 0;
    (document.querySelector('dialog[open]') || document.body).append(t); t.select(); const ok = document.execCommand('copy'); t.remove();
    if (!ok) throw new Error('Gagal menyalin. Salin manual: ' + teks);
  }
}
