// Pembantu umum: templat aman-XSS, format angka/tanggal, YouTube, WhatsApp.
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
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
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
export const hariIniWIB = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
export const namaBulan = (b) => { const [y, m] = b.split('-'); return `${BULAN[m - 1]} ${y}`; };
export const bulanPendek = (b) => { const [y, m] = b.split('-'); return `${BULAN_PENDEK[m - 1]} ${y}`; };
export const tgl = (t) => { if (!t) return '-'; const [y, m, d] = t.slice(0, 10).split('-'); return `${+d} ${BULAN[m - 1]} ${y}`; };
export const tglPendek = (t) => { if (!t) return '-'; const [y, m, d] = t.slice(0, 10).split('-'); return `${+d} ${BULAN_PENDEK[m - 1]} ${y}`; };
export const tglHari = (t) => `${HARI[hariKe(t)]}, ${tgl(t)}`;
export const waktuWIB = (w) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(w)) + ' WIB';
/** Rangkum daftar bulan: ['2027-01','2027-02','2027-03'] -> 'Jan–Mar 2027' */
export function rangkumBulan(daftar) {
  const u = [...daftar].sort(); const grup = [];
  for (const b of u) { const g = grup.at(-1); if (g && tambahBulan(g.at(-1), 1) === b) g.push(b); else grup.push([b]); }
  return grup.map((g) => g.length === 1 ? bulanPendek(g[0]) : g[0].slice(0, 4) === g.at(-1).slice(0, 4)
    ? `${BULAN_PENDEK[g[0].slice(5) - 1]}–${bulanPendek(g.at(-1))}` : `${bulanPendek(g[0])} – ${bulanPendek(g.at(-1))}`).join(', ');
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
export const urutRumah = (a, b) => a.no_rumah.localeCompare(b.no_rumah, 'id', { numeric: true });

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
