// Poster Jadwal Ronda: templat HTML/CSS murni, pratinjau, serta ekspor PNG dan PDF.
// Poster hidup di Shadow DOM dengan gaya sendiri, jadi warnanya tidak pernah ikut Mode Gelap
// dan isi yang diekspor sama persis dengan yang tampil di layar.
import { muat } from './cdn.js?v=20261230-14';
import { html, tgl, namaRumah, unduhBlob, BULAN_PENDEK, dua, HARI, hariKe } from './util.js?v=20261230-14';
import { HURUF, jadwalAktif, daftarGrup, anggotaGrup, aturanKompensasi, malamJadwal, sebabLibur, slotRonda, jamTeks, kapanRonda, mundurTeks, malamHari } from './logic.js?v=20261230-14';
import { akhirDari } from './lawas.js?v=20261230-14';

const LEBAR = 1200, LOGO = 'assets/logo-blok-c.png', FONT = 'assets/arimo-latin.woff2';
const ATURAN = `1. Ronda dilakukan setiap malam minggu
2. Jam ronda dimulai dari jam 00.00 s/d 04.00
3. Uang kompensasi ronda tidak hadir Rp. 50.000 (diserahkan langsung atau TF kepada Ketua Ronda)
4. Kondisi sakit parah tidak dikenakan kompensasi
5. Bagi yang bekerja dimalam minggu mohon info kepada ketua group`;

const BARIS_LAMA = /^\s*(\d+)[.)]\s*(uang )?kompensasi (ronda )?tidak hadir Rp\.? ?[\d.]+ *(\(diserahkan langsung atau (TF|transfer) ke(pada)? ketua ronda\))?\.?\s*$/i;
const BLOK = [/^\s*(\d+)[.)]\s*Kompensasi tidak hadir Rp[\d.]+\/orang/i, /^\s*\d+[.)]\s*Hanya 1 orang kompensasi/i, /^\s*\d+[.)]\s*2 orang atau lebih/i, /^\s*\d+[.)]\s*Kompensasi susulan/i];
/** Mengganti n baris mulai dari i, lalu menomori ulang baris sesudahnya. isi = teks tanpa nomor. */
const gantiBaris = (baris, i, n, isi) => { const no = +(/^\s*(\d+)/.exec(baris[i])?.[1] || i + 1), geser = isi.length - n; return [...baris.slice(0, i), ...isi.map((x, k) => `${no + k}. ${x}`), ...baris.slice(i + n).map((x) => x.replace(/^(\s*)(\d+)(?=[.)])/, (_, s, a) => s + (+a + geser)))]; };
const cariBlok = (baris) => baris.findIndex((_, i) => BLOK.every((r, k) => r.test(baris[i + k] || '')));
/** Aturan tanpa empat poin kompensasi, untuk halaman Ronda yang menampilkannya di kartu sendiri. */
export function tanpaKompensasi(teks) { const b = teks.split('\n'), i = cariBlok(b); return (i < 0 ? b : gantiBaris(b, i, BLOK.length, [])).join('\n'); }
/** Empat poin kompensasi selalu ada dan nominalnya mengikuti tarif. Teks lain yang ditulis pengurus tidak diubah. */
function pasangKompensasi(db, teks) {
  const b = teks.split('\n'), i = cariBlok(b), j = b.findIndex((x) => BARIS_LAMA.test(x)), isi = aturanKompensasi(db);
  if (i >= 0) return gantiBaris(b, i, BLOK.length, isi).join('\n'); if (j >= 0) return gantiBaris(b, j, 1, isi).join('\n');
  while (b.length && !b[b.length - 1].trim()) b.pop(); const no = Math.max(0, ...b.map((x) => +(/^\s*(\d+)[.)]/.exec(x)?.[1] || 0)));
  return [...b, ...isi.map((x, k) => `${no + k + 1}. ${x}`)].join('\n');
}
/** Aturan bawaan mengikuti Pengaturan Ronda; teks yang ditulis sendiri oleh pengurus tidak pernah diubah, kecuali empat poin kompensasinya. */
export function aturanPoster(db, teks) {
  const hasil = aturanDasar(db, teks); return db.kompensasi_siap && (teks == null || teks.trim()) ? pasangKompensasi(db, hasil) : hasil;
}
function aturanDasar(db, teks) {
  if (teks != null && teks.trim() !== ATURAN) return teks; const { ronda_hari_aktif: hari, ronda_jam_selesai: selesai } = db.ronda;
  return ATURAN.replace('setiap malam minggu', hari.length === 1 && !hari[0] ? 'setiap malam minggu' : kapanRonda(hari)).replace('04.00', jamTeks(selesai)).replace('dimalam minggu', hari.length > 1 ? 'pada malam rondanya' : hari[0] ? `di malam ${HARI[hari[0]]}` : 'dimalam minggu');
}
/** Data dan draf lama sempat menyimpan 'RT 02'; penulisan resminya 'RT 002'. */
export const rapiJabatan = (s) => String(s ?? '').replace(/\bRT\s*02\b/g, 'RT 002');
/** Pengaturan poster: yang tersimpan di atas nilai bawaan. */
export function setelanPoster(db, hariIni) {
  const p = db.poster || {}, rt = { aktif: true, header: 'Approved', jabatan: '( Ketua RT 002 )', ...p.rt }, s = db.settings;
  return { logo: p.logo || '', aturan: aturanPoster(db, p.aturan), tempat_tanggal: p.tempat_tanggal ?? `Tangerang, ${tgl(hariIni)}`,
    // Nama yang belum ditulis di poster mengikuti Kop Surat & Pejabat.
    rt: { ...rt, nama: rt.nama || s.nama_ketua_rt || '', jabatan: rapiJabatan(rt.jabatan) },
    keamanan: { aktif: false, header: 'Mengetahui', jabatan: '( Keamanan Blok C )', ...p.keamanan, nama: p.keamanan?.nama || s.nama_ketua_ronda || '' } };
}
/** Poster jadwal resmi terakhir, selalu mengikuti regu di Menu Ronda. Tanggalnya sudah melewati malam yang ditunda. */
export const posterAktif = (db, hariIni) => ({ mulai: jadwalAktif(db).mulai, hari: jadwalAktif(db).hari_aktif, malam: malamJadwal(db, jadwalAktif(db)).filter((m) => m.grup).map((m) => ({ tanggal: m.tanggal, i: HURUF.indexOf(m.grup) })), libur: jadwalAktif(db).libur, setelan: setelanPoster(db, hariIni),
  regu: daftarGrup(db).map((g) => anggotaGrup(db, g).map((a) => ({ nama: a.nama, rumah: a.warga?.no_rumah, ketua: a.is_ketua }))) });
export const namaBerkas = (m) => `Jadwal-Ronda-Blok-C-${m.mulai}`;

const GAYA = `
.poster,.poster *{box-sizing:border-box;margin:0;padding:0;border:0 solid;min-width:0}
.poster{all:initial;display:flex;flex-direction:column;box-sizing:border-box;width:${LEBAR}px;min-height:2138px;background:#eef2f8;color:#111;font:400 21px/1.36 ArimoPoster,Arimo,Arial,"Liberation Sans",Helvetica,sans-serif;text-align:left;-webkit-text-size-adjust:none;text-size-adjust:none;-webkit-font-smoothing:antialiased}
.kepala{position:relative;height:330px;flex:none;background:repeating-linear-gradient(45deg,rgba(255,255,255,.035) 0 1.5px,transparent 1.5px 28px),repeating-linear-gradient(-45deg,rgba(255,255,255,.035) 0 1.5px,transparent 1.5px 28px),radial-gradient(ellipse 620px 330px at 50% 0,#1d4b88 0,#133765 52%,#0b2547 100%)}
.logo{position:absolute;left:48px;top:70px;width:190px;height:190px;border-radius:50%;overflow:hidden}
.logo img{display:block;width:100%;height:100%;object-fit:contain}
.logo.ganti{background:#fff;border:5px solid #d6a63d}
.judul{position:absolute;left:274px;width:802px;top:48px;text-align:center;font-weight:700;font-size:82px;line-height:82px;letter-spacing:2.2px;white-space:nowrap;color:#d6a63d;background:linear-gradient(180deg,#f6dc93 8%,#e2be62 30%,#d7ac4b 45%,#c7952d 62%,#a97721 95%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 3px 3px rgba(0,0,0,.35))}
.subjudul{position:absolute;left:274px;width:802px;top:231px;text-align:center;font-weight:700;font-size:27px;line-height:38px;color:#fff}
.pita{position:absolute;left:100px;right:100px;top:304px;height:52px;line-height:52px;text-align:center;font-weight:700;font-size:23px;background:linear-gradient(180deg,#f4d98c,#d9ab45);clip-path:polygon(18px 0,calc(100% - 18px) 0,100% 50%,calc(100% - 18px) 100%,18px 100%,0 50%)}
.sesuai{flex:none;margin:52px 40px -28px;padding:17px 24px 18px 26px;background:#fdeeed;border:2px solid #dd9a95;border-left:10px solid #b3161d;border-radius:14px;font-size:21px;line-height:30px;overflow-wrap:anywhere}
.sesuai b{font-weight:700;color:#8f1118}.sesuai h2{font-size:23px;line-height:30px;font-weight:700;color:#b3161d;letter-spacing:.4px;margin-bottom:4px}
.sesuai ul{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:4px 26px;margin:7px 0}.sesuai li{font-size:19px;line-height:26px;padding-left:16px;position:relative}.sesuai li::before{content:"";position:absolute;left:0;top:10px;width:7px;height:7px;border-radius:50%;background:#b3161d}
.isi{flex:1;display:flex;gap:26px;padding:54px 40px 50px}
.kiri{width:516px;flex:none}.kanan{flex:1;display:flex;flex-direction:column}
.matriks{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:var(--jt);text-align:center;font-weight:700}
.matriks .bulan{height:calc(46px*var(--kh));background:#0e2a52;color:#fff;font-size:calc(24px*var(--kf));line-height:1.1;border:1px solid #0e2a52}
.matriks .m{height:calc(58px*var(--kh));background:#1d4a86;color:#fff;font-size:calc(20px*var(--kf));line-height:1.18;border:1px solid #1b3a6b}
.matriks td{height:calc(36px*var(--kt));background:#fff;border:1px solid #1b3a6b;font-size:calc(21px*var(--kf));line-height:1;vertical-align:middle}
.matriks .genap td{background:#e3eaf5}.matriks col:first-child{width:138px}
.segi{display:inline-block;width:0;height:0;border-style:solid;border-width:0 calc(7px*var(--kf)) calc(14px*var(--kf));border-color:transparent transparent #1d62b0;vertical-align:middle}
.legenda{display:inline-flex;align-items:center;gap:11px;height:54px;padding:0 25px 0 29px;margin-bottom:23px;background:#fff;border:2px solid #b9c4d6;border-radius:9px;font-size:20px;--kf:1.1}
.note{background:#fbf0c6;border:2px solid #dcae45;border-radius:14px;padding:23px 16px 22px 18px}
.note h2{font-size:27px;line-height:36px;font-weight:700;margin-bottom:9px}.note p{font-size:20px;line-height:31px;overflow-wrap:anywhere}
.regu{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:var(--jk) 18px;grid-auto-rows:minmax(min-content,1fr)}
.regu.pas{flex:none;grid-auto-rows:auto}
.kartu{background:#fff;border:3px solid #d6a63d;border-radius:14px;overflow:hidden}
.kartu h3{height:calc(52px*var(--kk));line-height:calc(48px*var(--kk));background:#0e2a52;border-bottom:4px solid #d6a63d;color:#fff;text-align:center;font-size:calc(25px*var(--kk));font-weight:700}
.kartu ol{list-style:none;padding:calc(10px*var(--kk)) 5px calc(12px*var(--kk)) 17px}
.kartu li{display:flex;gap:.28em;font-size:calc(21px*var(--kk));line-height:calc(28.6px*var(--kk))}
.kartu li b{font-weight:400;flex:none}.kartu li span{white-space:nowrap}
@supports (not (appearance:none)) and (not (inset:0)){.isi>*+*{margin-left:26px}.legenda>*+*{margin-left:11px}.kartu li>*+*{margin-left:.28em}}.kartu li.lipat span{white-space:normal;overflow-wrap:anywhere}
.kartu .ketua,.kartu .ketua b{color:#b3161d;font-weight:700}
.ttd{margin-top:20px;display:grid;grid-template-columns:282px;justify-content:end;gap:8px 0}
.ttd.dua{grid-template-columns:1fr 1fr;justify-content:stretch;column-gap:20px}
.tanggal{grid-column:-2/-1;text-align:right;font-size:21px;line-height:28px;justify-self:end}
.ttd:not(.dua) .tanggal{white-space:nowrap}
.kotak{border:1.5px solid #8fa3c4;background:#fff;text-align:center}
.kotak .atas{height:41px;line-height:40px;background:#dfe7f3;border-bottom:1.5px solid #8fa3c4;font-size:22px}
.kotak .asli{height:80px;line-height:80px;border-bottom:1.5px solid #8fa3c4;font-size:18px;color:#8a8a8a}
.kotak .nama{padding-top:5px;font-size:19px;line-height:26px;font-weight:700;text-decoration:underline;text-underline-offset:2px}.kotak .jabatan{font-size:19px;line-height:26px;padding:6px 6px 7px}
.kaki{flex:none;height:88px;border-top:6px solid #d6a63d;background:#0e2a52;color:#fff;text-align:center;padding-top:13px}
.kaki b{display:block;font-size:24px;line-height:32px;font-weight:700}.kaki small{display:block;font-size:14px;line-height:20px;color:#b9c7de}`;

const jepit = (n, a, b) => Math.min(b, Math.max(a, n));
/** Skala tabel dan kartu supaya 8 regu persis acuan, dan 9-14+ regu tetap seimbang. */
function skala(regu, setelan) {
  const n = regu.length, tabel = Math.ceil(n / 4), baris = Math.ceil(n / 2), isi = Math.max(1, ...regu.map((r) => r.length));
  const ttd = setelan.rt.aktif || setelan.keamanan.aktif ? 270 : 0;
  const kt = tabel <= 2 ? 1 : jepit((1370 - tabel * 20) / (tabel * (104 + 36 * n)), .62, 1);
  const kk = baris <= 4 && isi <= 9 ? 1 : jepit((1700 - ttd + (tabel > 2 ? 200 : 0) - baris * 20) / (baris * (78 + isi * 28.6)), .72, 1);
  return `--kt:${kt.toFixed(3)};--kh:${Math.max(kt, .78).toFixed(3)};--kf:${Math.max(kt ** .7, .7).toFixed(3)};--jt:${tabel > 2 ? 20 : 26}px;--kk:${kk.toFixed(3)};--jk:${baris > 4 ? 16 : 22}px`;
}
const BULAN = (t) => tgl(t).split(' ')[1].toUpperCase();
function judulBulan(a, z) {
  const [ya, yz] = [a.slice(0, 4), z.slice(0, 4)];
  return a.slice(0, 7) === z.slice(0, 7) ? `${BULAN(a)} ${ya}` : ya === yz ? `${BULAN(a)} - ${BULAN(z)} ${ya}` : `${BULAN(a)} ${ya} - ${BULAN(z)} ${yz}`;
}
const kotakTtd = (p) => html`<div class="kotak"><p class="atas">${p.header || '\u00a0'}</p><p class="asli">(tanda tangan asli)</p><p class="nama">${p.nama || '....................'}</p><p class="jabatan">${p.jabatan || '\u00a0'}</p></div>`;

/** Blok merah penyesuaian jadwal. Lebih dari satu penundaan ditulis sebagai daftar dua kolom; tinggi poster mengikuti isinya. */
const penyesuaian = (libur, hari) => libur.length > 0 && html`<div class="sesuai"><h2>PENYESUAIAN JADWAL</h2>${libur.length === 1
  ? html`<p>Ronda warga ${malamHari(libur[0].tanggal)} <b>${tgl(libur[0].tanggal)}</b> ditiadakan (pengamanan dialihkan kepada pihak keamanan) sehubungan dengan <b>${sebabLibur(libur[0])}</b>. Jadwal seluruh regu otomatis disesuaikan ${mundurTeks(hari)}.</p>`
  : html`<p>Ronda warga pada ${hari.length === 1 ? `malam ${HARI[hari[0]]}` : 'malam'} berikut ditiadakan (pengamanan dialihkan kepada pihak keamanan):</p><ul>${libur.map((l) => html`<li><b>${tgl(l.tanggal)}</b>: ${sebabLibur(l)}</li>`)}</ul><p>Jadwal seluruh regu setelahnya otomatis disesuaikan ${mundurTeks(hari)} untuk setiap penundaan.</p>`}</div>`;
function templat({ mulai, hari = [0], malam, libur = [], regu, setelan: s }, logo) {
  if (!malam?.length) malam = regu.map((_, i) => ({ tanggal: slotRonda(mulai, hari, i), i }));
  const n = regu.length, ttd = [s.keamanan, s.rt].filter((p) => p.aktif);
  const potong = Array.from({ length: Math.ceil(malam.length / 4) }, (_, i) => i * 4);
  return html`<div class="poster" style="${skala(regu, s)}"><div class="kepala"><div class="logo ${s.logo && 'ganti'}"><img src="${logo}" alt=""/></div><h1 class="judul">JADWAL RONDA<br/>${hari.length === 1 ? `MALAM ${HARI[hari[0]].toUpperCase()}` : hari.length === 7 ? 'SETIAP MALAM' : 'WARGA'}</h1><p class="subjudul">PERUM KUTABUMI 7 ASTINA - BLOK C</p><p class="pita">PERIODE: ${tgl(malam[0].tanggal).toUpperCase()} s/d ${tgl(akhirDari(malam).tanggal).toUpperCase()}</p></div>${penyesuaian(libur, hari)}
  <div class="isi"><div class="kiri">${potong.map((o) => { const m = malam.slice(o, o + 4);
    return html`<table class="matriks"><colgroup><col/>${m.map(() => html`<col/>`)}</colgroup><tbody><tr><th class="bulan" colspan="${m.length + 1}">${judulBulan(m[0].tanggal, akhirDari(m).tanggal)}</th></tr><tr><th class="m">GROUP<br/>RONDA</th>${m.map(({ tanggal: t }, i) => html`<th class="m">${hari.length === 1 ? `M${o + i + 1}` : HARI[hariKe(t)].toUpperCase()}<br/>(${t.slice(8)} ${BULAN_PENDEK[t.slice(5, 7) - 1]})</th>`)}</tr>
    ${regu.map((_, g) => html`<tr class="${g % 2 ? 'genap' : ''}"><td>GROUP ${HURUF[g]}</td>${m.map((x) => html`<td>${x.i === g && html`<i class="segi"></i>`}</td>`)}</tr>`)}</tbody></table>`; })}
    <div class="legenda"><i class="segi"></i><span>: Jadwal Tugas Ronda</span></div>
    ${s.aturan.trim() && html`<div class="note"><h2>NOTE / ATURAN RONDA:</h2>${s.aturan.split('\n').filter((b) => b.trim()).map((b) => html`<p>${b.trim()}</p>`)}</div>`}</div>
  <div class="kanan"><div class="regu ${n <= 8 && 'pas'}">${regu.map((d, g) => html`<div class="kartu"><h3>GROUP ${HURUF[g]}</h3><ol>${d.map((a, i) => html`<li class="${a.ketua && 'ketua'}"><b>${i + 1}.</b><span>${namaRumah(a.nama, a.rumah)}${a.ketua && ' (Ketua)'}</span></li>`)}</ol></div>`)}</div>
    ${ttd.length > 0 && html`<div class="ttd ${ttd.length === 2 && 'dua'}">${s.tempat_tanggal.trim() && html`<p class="tanggal">${s.tempat_tanggal}</p>`}${ttd.map(kotakTtd)}</div>`}</div></div>
  <div class="kaki"><b>PERUMAHAN KUTABUMI 7 ASTINA - BLOK C</b><small>blokc.adiputra.org • Dikembangkan oleh Adiputra Digital Studio</small></div></div>`;
}

const keDataUrl = (blob) => new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => gagal(new Error('Gagal membaca berkas.')); r.readAsDataURL(blob); });
let aset, siap = null;
/** Font dan logo bawaan dimuat sekali sebagai data URL supaya kanvas ekspor tidak pernah tercemar. */
export const muatAset = () => aset ?? (aset = (async () => {
  const ambil = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error('Gagal memuat bahan poster. Periksa koneksi internet lalu coba lagi.'); return keDataUrl(await r.blob()); };
  const [font, logo] = await Promise.all([ambil(FONT), ambil(LOGO)]);
  const f = new FontFace('ArimoPoster', `url(${font})`, { weight: '400 700' }); document.fonts.add(await f.load());
  return siap = { font, logo };
})().catch((e) => { aset = null; throw e; }));

/** Kecilkan nama yang terlalu panjang; bila masih tidak muat, lipat ke baris berikutnya. */
function paskan(akar) {
  for (const li of akar.querySelectorAll('.kartu li')) {
    const teks = li.querySelector('span'), ruang = teks.clientWidth, perlu = teks.scrollWidth;
    if (!ruang || perlu <= ruang) continue;
    const k = ruang / perlu * .985; li.style.fontSize = `calc(21px*var(--kk)*${Math.max(k, .74).toFixed(3)})`; if (k < .74) li.className += ' lipat';
  }
}
const pantau = new ResizeObserver((e) => e.forEach(({ target }) => ukur(target)));
function ukur(wadah) {
  const p = wadah.shadowRoot?.querySelector('.poster'); if (!p || !wadah.clientWidth) return;
  const k = wadah.clientWidth / LEBAR; p.style.transform = `scale(${k})`; p.style.transformOrigin = '0 0'; wadah.style.height = `${Math.ceil(p.offsetHeight * k)}px`;
}
/** Pasang pratinjau ke dalam elemen; lebarnya mengikuti elemen itu. */
export async function pasangPoster(wadah, model) {
  if (!siap) await muatAset();
  const akar = wadah.shadowRoot || wadah.attachShadow({ mode: 'open' });
  akar.innerHTML = `<style>:host{display:block;overflow:hidden}${GAYA}</style>${templat(model, model.setelan.logo || siap.logo)}`;
  ukur(wadah); paskan(akar); ukur(wadah); pantau.observe(wadah);
}

async function kanvas(model) {
  await muatAset(); await document.fonts.load('700 21px ArimoPoster');
  // Poster ukuran penuh di luar layar: hasil tidak bergantung pada lebar layar pengguna.
  const wadah = document.createElement('div'); wadah.style.cssText = `position:fixed;left:-20000px;top:0;width:${LEBAR}px`; document.body.append(wadah);
  try {
    await pasangPoster(wadah, model); pantau.unobserve(wadah);
    await Promise.all([...wadah.shadowRoot.querySelectorAll('img')].map((i) => i.decode()));
    const p = wadah.shadowRoot.querySelector('.poster'), tinggi = p.offsetHeight; p.style.transform = '';
    // Batas kanvas Safari iOS sekitar 16,7 juta piksel.
    const k = jepit(Math.sqrt(16e6 / (LEBAR * tinggi)), 2, 3), w = Math.round(LEBAR * k), h = Math.round(tinggi * k);
    // Safari tidak ikut membesarkan elemen ber-position di dalam foreignObject, jadi di sana skalanya memakai zoom CSS.
    const safari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent), [vw, vh] = safari ? [w, h] : [LEBAR, tinggi]; if (safari) p.style.zoom = k;
    const isi = new XMLSerializer().serializeToString(p), gaya = `@font-face{font-family:ArimoPoster;font-weight:400 700;src:url(${siap.font})}${GAYA}`.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${vw} ${vh}"><foreignObject width="${vw}" height="${vh}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${gaya}</style>${isi}</div></foreignObject></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    // Safari kadang melukis sebelum logo dan font di dalam SVG siap, jadi dilukis ulang setelah jeda.
    const ulang = safari ? 3 : 1;
    for (let i = 0; i < ulang; i++) { if (i) await new Promise((ok) => setTimeout(ok, 250)); x.fillStyle = '#eef2f8'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); }
    return c;
  } finally { wadah.remove(); }
}
export async function unduhPng(model) {
  const c = await kanvas(model), blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Gambar poster gagal dibuat. Coba lagi, atau pakai Unduh PDF.');
  unduhBlob(blob, namaBerkas(model) + '.png');
}
/** Satu halaman A4 portrait; poster diperkecil proporsional sehingga aman juga di kertas F4. */
export async function unduhPdf(model) {
  const [c] = await Promise.all([kanvas(model), muat('jspdf')]);
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), W = 210, H = 297, tepi = 5;
  const k = Math.min((W - 2 * tepi) / c.width, (H - 2 * tepi) / c.height), w = c.width * k, h = c.height * k;
  doc.addImage(c.toDataURL('image/jpeg', .94), 'JPEG', (W - w) / 2, (H - h) / 2, w, h);
  doc.setProperties({ title: namaBerkas(model), author: 'Pengurus Blok C RT 002/RW 016' }); doc.save(namaBerkas(model) + '.pdf');
}
/** Logo unggahan dikecilkan ke kotak 480px (utuh, tidak terpotong) lalu disimpan sebagai data URL. */
export async function bacaLogo(file) {
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) throw new Error('Pilih gambar PNG, JPG, WEBP, atau SVG.');
  if (file.size > 10e6) throw new Error('Ukuran gambar maksimal 10 MB.');
  const img = new Image(); img.src = await keDataUrl(file);
  try { await img.decode(); } catch { throw new Error('Gambar tidak bisa dibaca. Coba berkas lain.'); }
  const S = 480, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), lebar = img.naturalWidth || S, tinggi = img.naturalHeight || S, k = Math.min(S / lebar, S / tinggi);
  const lukis = () => { x.imageSmoothingQuality = 'high'; x.drawImage(img, (S - lebar * k) / 2, (S - tinggi * k) / 2, lebar * k, tinggi * k); };
  lukis(); const png = c.toDataURL('image/png'); if (png.length < 400000) return png;
  x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); lukis(); return c.toDataURL('image/jpeg', .9);
}
