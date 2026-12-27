// Pengumuman penundaan ronda: teks WhatsApp dan kartu PNG. Kartunya dilukis langsung di kanvas, tanpa layanan luar.
import { tgl, tglHari, namaRumah } from './util.js?v=20261227-24';
import { liburPada, penggantiLibur, sebabLibur, anggotaPada, malamHari, mundurTeks, hariPada, jamRonda } from './logic.js?v=20261227-24';
import { muatAset } from './poster.js?v=20261227-24';
import { kotakBulat } from './lawas.js?v=20261227-24';

const JUDUL = 'PEMBERITAHUAN PENYESUAIAN JADWAL RONDA', TEMPAT = 'Perumahan Kutabumi 7 Astina Blok C';
export const berkasKartu = (tanggal) => `Pengumuman-Ronda-Ditiadakan-${tanggal}.png`;

export function teksTunda(db, tanggal) {
  const l = liburPada(db, tanggal), p = penggantiLibur(db, tanggal), ketua = p && anggotaPada(db, p.tanggal).find((a) => a.is_ketua);
  return [`*${JUDUL}*\n${TEMPAT}`, 'Yth. Bapak/Ibu Warga Blok C,',
    `Dengan hormat, kami sampaikan bahwa ronda warga ${malamHari(tanggal)}, *${tgl(tanggal)}* pukul ${jamRonda(db)} *DITIADAKAN* sehubungan dengan *${sebabLibur(l)}*.`,
    '🛡️ Pengamanan lingkungan pada malam tersebut dialihkan kepada pihak keamanan.',
    p && `📅 *Jadwal pengganti*\nGroup ${p.grup}${ketua ? ` (Ketua: ${namaRumah(ketua.nama, ketua.warga?.no_rumah)})` : ''} bertugas pada ${malamHari(p.tanggal)}, *${tgl(p.tanggal)}*. Jadwal seluruh regu setelahnya ikut ${mundurTeks(hariPada(db, tanggal))}.`,
    'Jadwal terbaru dapat dilihat di:\nhttps://blokc.adiputra.org', 'Terima kasih atas perhatian dan kerja samanya.\n*Pengurus Blok C*'].filter(Boolean).join('\n\n');
}

const L = 1080, TEPI = 64, FONT = 'ArimoPoster, Arial, sans-serif';
const NAVY = '#0e2a52', MERAH = '#b3161d', EMAS = '#d6a63d', TINTA = '#1b2536', ABU = '#55627a';
/** Dijalankan dua kali: tanpa `lukis` untuk mengukur tinggi, lalu untuk menggambar. Jadi teks sepanjang apa pun tidak terpotong. */
function susun(x, isi, logo, tinggi, lukis) {
  const huruf = (px, tebal) => { x.font = `${tebal ? 700 : 400} ${px}px ${FONT}`; };
  const baris = (teks, lebar) => {
    const h = []; let b = '';
    for (const kata of teks.split(' ')) {
      let k = kata;
      if (b && x.measureText(`${b} ${k}`).width <= lebar) { b += ` ${k}`; continue; }
      if (b) h.push(b);
      while (x.measureText(k).width > lebar) { let n = k.length; while (n > 1 && x.measureText(k.slice(0, n)).width > lebar) n--; h.push(k.slice(0, n)); k = k.slice(n); }
      b = k;
    }
    return b ? [...h, b] : h;
  };
  /** Menulis teks berlipat mulai dari tepi atas y; mengembalikan y setelahnya. */
  const tulis = (teks, kiri, y, lebar, px, { tebal, warna = TINTA, jarak = 1.32, rata = 'left' } = {}) => {
    huruf(px, tebal); x.fillStyle = warna; x.textAlign = rata; x.textBaseline = 'alphabetic';
    for (const b of baris(teks, lebar)) { if (lukis) x.fillText(b, rata === 'center' ? kiri + lebar / 2 : kiri, y + px * .98); y += px * jarak; }
    return y;
  };
  const kotak = (kiri, y, w, h, r, warna, garis, tebal = 2) => { if (!lukis) return; x.beginPath(); kotakBulat(x, kiri, y, w, h, r); x.fillStyle = warna; x.fill(); if (garis) { x.strokeStyle = garis; x.lineWidth = tebal; x.stroke(); } };
  if (lukis) {
    x.fillStyle = '#eef2f8'; x.fillRect(0, 0, L, tinggi);
    const g = x.createRadialGradient(L / 2, 0, 0, L / 2, 0, 700); g.addColorStop(0, '#1d4b88'); g.addColorStop(.55, '#133765'); g.addColorStop(1, '#0b2547');
    x.fillStyle = g; x.fillRect(0, 0, L, 200); x.fillStyle = EMAS; x.fillRect(0, 200, L, 6);
    x.save(); x.beginPath(); x.arc(TEPI + 62, 100, 62, 0, 7); x.fillStyle = '#fff'; x.fill(); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(logo, TEPI, 38, 124, 124); x.restore();
  }
  tulis('PERUMAHAN KUTABUMI 7 ASTINA', TEPI + 154, 52, L - 2 * TEPI - 154, 38, { tebal: 1, warna: '#f1cf7d' }); tulis('BLOK C  •  RT 002 / RW 016', TEPI + 154, 106, L - 2 * TEPI - 154, 30, { warna: '#fff' });

  let y = 252; const w = L - 2 * TEPI;
  y = tulis('PEMBERITAHUAN', TEPI, y, w, 34, { tebal: 1, warna: ABU, rata: 'center' });
  y = tulis('PENYESUAIAN JADWAL RONDA', TEPI, y + 2, w, 56, { tebal: 1, warna: MERAH, rata: 'center' }) + 26;

  // Panel merah: malam yang ditiadakan. Tinggi panel diukur dari isinya sebelum latarnya dilukis.
  const panel = (atas, isiPanel, gambar) => { const simpan = lukis; lukis = false; const bawah = isiPanel(atas); lukis = simpan; gambar(bawah - atas); isiPanel(atas); return bawah; };
  const dalam = TEPI + 44, lebar = w - 88;
  y = panel(y, (a) => {
    let b = tulis(`Ronda warga ${isi.malam}`, dalam, a + 38, lebar, 32, { warna: TINTA, rata: 'center' });
    b = tulis(isi.tanggal, dalam, b + 6, lebar, 60, { tebal: 1, warna: MERAH, rata: 'center' }) + 12;
    kotak(L / 2 - 190, b, 380, 74, 37, MERAH); tulis('DITIADAKAN', dalam, b + 16, lebar, 38, { tebal: 1, warna: '#fff', rata: 'center' });
    return b + 74 + 40;
  }, (h) => { kotak(TEPI, y, w, h, 26, '#fdeeed', '#e2a19c', 3); }) + 26;

  const baca = (label, teks) => { y = panel(y, (a) => tulis(teks, dalam, tulis(label, dalam, a + 26, lebar, 26, { tebal: 1, warna: ABU }) + 4, lebar, 36, { tebal: 1, warna: TINTA }) + 24,
    (h) => { kotak(TEPI, y, w, h, 20, '#fff', '#cfd8e6'); kotak(TEPI, y + 20, 8, h - 40, 4, MERAH); }) + 18; };
  baca('ALASAN', isi.alasan); baca('PENGAMANAN', 'Dialihkan kepada pihak keamanan');

  if (isi.pengganti) y = panel(y, (a) => {
    let b = tulis('JADWAL PENGGANTI', dalam, a + 28, lebar, 26, { tebal: 1, warna: '#f1cf7d' });
    b = tulis(`Group ${isi.pengganti.grup}`, dalam, b + 6, lebar, 50, { tebal: 1, warna: '#fff' });
    b = tulis(isi.pengganti.tanggal, dalam, b, lebar, 38, { tebal: 1, warna: '#fff' });
    return tulis(`Jadwal seluruh regu setelahnya otomatis ${isi.mundur}.`, dalam, b + 8, lebar, 28, { warna: '#d3deef' }) + 28;
  }, (h) => { kotak(TEPI, y, w, h, 20, NAVY); }) + 18;

  y = Math.max(y + 22, 1350 - 116);
  if (lukis) { x.fillStyle = NAVY; x.fillRect(0, y, L, 116); x.fillStyle = EMAS; x.fillRect(0, y, L, 6); }
  tulis('blokc.adiputra.org', TEPI, y + 24, w, 34, { tebal: 1, warna: '#fff', rata: 'center' }); tulis('Pengurus Blok C', TEPI, y + 68, w, 24, { warna: '#b9c7de', rata: 'center' });
  return y + 116;
}
/** Kanvas 2160 piksel, tetap di bawah batas kanvas Safari iOS. */
export async function kartuTunda(db, tanggal) {
  const aset = await muatAset(); await Promise.all([400, 700].map((b) => document.fonts.load(`${b} 30px ArimoPoster`)));
  const logo = new Image(); logo.src = db.poster?.logo || aset.logo; await logo.decode();
  const l = liburPada(db, tanggal), p = penggantiLibur(db, tanggal), isi = { tanggal: tgl(tanggal), malam: malamHari(tanggal), mundur: mundurTeks(hariPada(db, tanggal)), alasan: sebabLibur(l), pengganti: p && { grup: p.grup, tanggal: tglHari(p.tanggal) } };
  const c = document.createElement('canvas'), x = c.getContext('2d'), tinggi = Math.ceil(susun(x, isi, logo, 0, false));
  c.width = L * 2; c.height = tinggi * 2; x.scale(2, 2); susun(x, isi, logo, tinggi, true);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); if (!blob) throw new Error('Gambar pengumuman gagal dibuat. Coba lagi.');
  return { kanvas: c, blob };
}
