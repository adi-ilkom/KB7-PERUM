import { html, ikon, rp, rangkumBulan, tambahBulan, linkWA, salin, unduhBlob, alamat, alamatNama } from '../lib/util.js?v=20261230-14';
import { kepala, kosong, toast } from '../lib/ui.js?v=20261230-14';
import { store, adalahAdmin } from '../data/store.js?v=20261230-14';
import { app, bulanKini } from '../lib/app.js?v=20261230-14';
import { jepitMulai, wajibIpl, sudahLunas, jumlahTarif } from '../lib/logic.js?v=20261230-14';
import { qrisDinamis, periksaQris } from '../lib/qris.js?v=20261230-14';
import { muat } from '../lib/cdn.js?v=20261230-14';
import { gantiAnak } from '../lib/lawas.js?v=20261230-14';

const v = { rumah: '', jenis: 'ipl', n: 1 };
const nominal = () => v.jenis === 'ipl' ? jumlahTarif(store.db, bulanBayar()).total : store.db.settings.kompensasi_ronda;
/** N bulan tertua yang belum dibayar untuk rumah terpilih. */
function bulanBayar(n = v.n) {
  const db = store.db, w = db.warga.find((x) => x.id === v.rumah), h = [];
  for (let b = w ? jepitMulai(w.mulai_ipl, db) : bulanKini(); h.length < n; b = tambahBulan(b, 1)) if (!w || wajibIpl(db, w, b) && !sudahLunas(db, w, b)) h.push(b);
  return h;
}
const untuk = () => v.jenis === 'ipl' ? `IPL ${rangkumBulan(bulanBayar())}` : 'Kompensasi ronda';
function qrCanvas(teks) {
  // Pustaka qrcodejs gagal pada panjang tertentu; turunkan tingkat koreksi bila perlu.
  for (const k of ['M', 'L', 'Q']) try { const el = document.createElement('div'); new window.QRCode(el, { text: teks, width: 560, height: 560, correctLevel: window.QRCode.CorrectLevel[k] }); const asal = el.querySelector('canvas'); if (!asal) continue;
    // Disalin ke kanvas sendiri: qrcodejs menyembunyikan kanvas aslinya sesaat setelah menggambar.
    const c = document.createElement('canvas'); c.width = c.height = 560; c.getContext('2d').drawImage(asal, 0, 0); return c; } catch { /* coba tingkat berikutnya */ }
  throw new Error('Gambar QR gagal dibuat.');
}
export default {
  render() {
    const db = store.db, s = db.settings, terisi = s.bank_rekening || s.qris_statis, w = db.warga.find((x) => x.id === v.rumah);
    if (!terisi) return html`${kepala('Info Pembayaran')}<div class="kartu">${kosong('credit-card', 'Informasi rekening pembayaran sedang diperbarui oleh pengurus.', 'Sementara itu, pembayaran bisa diserahkan langsung kepada Bendahara.', adalahAdmin() && html`<a class="tombol tombol-utama mt-3" href="#/pengaturan">Isi rekening & QRIS</a>`)}</div>`;
    const pesan = `Assalamualaikum/Salam, saya ingin mengirim bukti pembayaran.\n\nNama: ${w?.nama || '-'}${w?.no_rumah ? `\nAlamat: ${alamat(w.no_rumah)}` : ''}\n${v.jenis === 'ipl' ? `Bulan IPL: ${rangkumBulan(bulanBayar())}` : 'Pembayaran: Kompensasi ronda'}\nNominal: ${rp(nominal())}\n\n(Bukti transfer saya lampirkan)`;
    return html`${kepala('Info Pembayaran', `IPL dibayar tanggal ${s.tgl_mulai_bayar}–${s.tgl_jatuh_tempo} setiap bulan.`)}<div class="grid gap-3 lg:grid-cols-2 items-start"><section class="kartu"><h2>1. Hitung pembayaran</h2><div class="grid gap-3 mt-3"><div class="kolom"><label for="by-rumah">Rumah Anda</label><select id="by-rumah" class="isian" data-ubah="rumah"><option value="">Pilih rumah</option>${db.warga.filter((x) => x.status === 'Aktif').map((x) => html`<option value="${x.id}" ${x.id === v.rumah && html`selected`}>${alamatNama(x.no_rumah, x.nama, ', ')}</option>`)}</select></div>
      <div class="kolom"><label for="by-jenis">Pembayaran</label><select id="by-jenis" class="isian" data-ubah="jenis">${[...Array.from({ length: 12 }, (_, i) => [`ipl-${i + 1}`, `IPL ${i + 1} bulan${i ? ' (rapel)' : ''}, ${rp(jumlahTarif(db, bulanBayar(i + 1)).total)}`]), ['ronda-1', `Kompensasi ronda, ${rp(s.kompensasi_ronda)}`]].map(([k, l]) => html`<option value="${k}" ${k === `${v.jenis}-${v.jenis === 'ipl' ? v.n : 1}` && html`selected`}>${l}</option>`)}</select></div></div>
      <div class="catatan mt-4"><span>${untuk()}</span><b class="block text-2xl text-navy angka">${rp(nominal())}</b></div><button class="tombol tombol-garis w-full mt-3" data-act="salinNominal">${ikon('copy')}Salin Nominal (${nominal()})</button></section>
      <div class="grid gap-3">${s.bank_rekening && html`<section class="kartu dana w-navy"><h2>2. Transfer ke rekening</h2><p class="mt-3 text-slate-600">${s.bank_nama}</p><p class="nilai angka !text-[28px] break-all">${s.bank_rekening}</p><p class="mt-1">a.n. <b>${s.bank_atas_nama}</b></p><button class="tombol tombol-utama w-full mt-4" data-act="salinRekening">${ikon('copy')}Salin Nomor Rekening</button></section>`}
      ${s.qris_statis && html`<section class="kartu text-center"><h2>${s.bank_rekening ? 'Atau bayar dengan QRIS' : '2. Bayar dengan QRIS'}</h2><p class="text-[15px] text-slate-600 mt-1">Nominal ${rp(nominal())} sudah terkunci di dalam kode.</p><div id="qr" class="grid place-items-center my-4 min-h-[240px]" role="img" aria-label="Kode QRIS ${rp(nominal())}"></div><button class="tombol tombol-garis w-full" data-act="unduhQr">${ikon('download')}Unduh Gambar QR</button><p class="bantuan">Simpan gambar, lalu pilih dari galeri di aplikasi bank atau e-wallet Anda. Periksa nama penerima sebelum membayar.</p></section>`}
      <section class="kartu"><h2>3. Kirim bukti pembayaran</h2>${s.wa_bendahara ? v.rumah ? html`<a class="tombol tombol-hijau w-full mt-3" target="_blank" rel="noopener" href="${linkWA(s.wa_bendahara, pesan)}">${ikon('message-circle')}Kirim Bukti ke WA Bendahara</a>` : html`<p class="text-slate-600 mt-2">Pilih rumah Anda di langkah 1 supaya pesan WhatsApp terisi otomatis.</p>` : html`<p class="text-slate-600 mt-2">Kirim bukti ke Bendahara di grup warga. Nomor WhatsApp belum diisi pengurus.</p>`}</section></div></div>`;
  },
  async setelah(akar) {
    const el = akar.querySelector('#qr'); if (!el) return;
    try { await muat('qrcode'); const c = qrCanvas(qrisDinamis(store.db.settings.qris_statis, nominal())); c.style.cssText = 'display:block;width:272px;height:272px'; gantiAnak(el, c); } catch (e) { el.textContent = e.message; }
  },
  ubah: { rumah(x) { v.rumah = x; app.gambar(); }, jenis(x) { const [j, n] = x.split('-'); v.jenis = j; v.n = +n; app.gambar(); } },
  aksi: {
    async salinRekening() { await salin(store.db.settings.bank_rekening.replace(/\D/g, '')); toast('Nomor rekening disalin.'); },
    async salinNominal() { await salin(String(nominal())); toast(`Nominal ${nominal()} disalin.`); },
    async unduhQr() {
      await muat('qrcode'); const s = store.db.settings, qr = qrCanvas(qrisDinamis(s.qris_statis, nominal())), c = document.createElement('canvas'); c.width = 720; c.height = 900; const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 720, 900); x.fillStyle = '#0D2447'; x.fillRect(0, 0, 720, 110); x.fillStyle = '#C99A2E'; x.fillRect(0, 110, 720, 6); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '700 32px "Plus Jakarta Sans",sans-serif'; x.fillText('QRIS — Kutabumi 7 Astina Blok C', 360, 66, 680);
      x.imageSmoothingEnabled = false; x.drawImage(qr, 80, 150); x.fillStyle = '#0D2447'; x.font = '800 44px "Plus Jakarta Sans",sans-serif'; x.fillText(rp(nominal()), 360, 775); x.font = '500 26px "Plus Jakarta Sans",sans-serif'; x.fillText(untuk(), 360, 818, 680); x.fillStyle = '#526077'; x.fillText(`a.n. ${periksaQris(s.qris_statis).merchant}`, 360, 858, 680);
      const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); unduhBlob(blob, `QRIS-Blok-C-${nominal()}.png`); toast('Gambar QR diunduh.');
    },
  },
};
