// QRIS statis -> dinamis (EMVCo TLV): tag 01=12, tag 54=nominal, tag 63=CRC16.
import { akhirDari } from './lawas.js?v=20261230-16';
export function crc16(teks) {
  let c = 0xFFFF;
  for (const b of new TextEncoder().encode(teks)) { c ^= b << 8; for (let i = 0; i < 8; i++) c = (c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1) & 0xFFFF; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
export function uraiQris(s) {
  const hasil = []; let i = 0;
  while (i < s.length) {
    const tag = s.slice(i, i + 2), len = s.slice(i + 2, i + 4), n = Number(len);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(len) || i + 4 + n > s.length) throw new Error('Format string QRIS tidak dikenali.');
    hasil.push([tag, s.slice(i + 4, i + 4 + n)]); i += 4 + n;
  }
  return hasil;
}
/** Memastikan string adalah QRIS utuh. Melempar Error dengan pesan yang jelas. */
export function periksaQris(teks) {
  const s = String(teks).trim(), t = uraiQris(s), peta = Object.fromEntries(t);
  if (peta['00'] !== '01' || akhirDari(t)?.[0] !== '63') throw new Error('String ini bukan kode QRIS yang lengkap.');
  if (crc16(s.slice(0, -4)) !== s.slice(-4).toUpperCase()) throw new Error('Kode CRC QRIS tidak cocok. Salin ulang string-nya secara utuh.');
  if (peta['53'] !== '360' || !peta['58'] || !peta['59']) throw new Error('QRIS harus memuat mata uang Rupiah dan nama merchant.');
  return { merchant: peta['59'], kota: peta['60'] || '' };
}
export function qrisDinamis(statis, nominal) {
  periksaQris(statis);
  if (!Number.isInteger(nominal) || nominal <= 0) throw new Error('Nominal tidak valid.');
  // Tag 54–57 lama (nominal & tip) dibuang supaya totalnya benar-benar terkunci.
  const t = uraiQris(String(statis).trim()).filter(([k]) => !['01', '54', '55', '56', '57', '63'].includes(k));
  t.push(['01', '12'], ['54', String(nominal)]);
  t.sort((a, b) => a[0] - b[0]);
  const isi = t.map(([k, v]) => k + String(v.length).padStart(2, '0') + v).join('') + '6304';
  return isi + crc16(isi);
}
