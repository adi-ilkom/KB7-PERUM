// Isi laporan absensi ronda yang dipakai bersama oleh halaman Absensi, PDF, dan teks WhatsApp.
import { rp, tglHari, waktuCatat, namaRumah } from './util.js?v=20261227-20';
import { grupPada, malamHari, malamRonda, petugasMalam, rekapMalam } from './logic.js?v=20261227-20';

/** Baris transparan "Dicatat oleh" dan, bila pernah dikoreksi pengurus, "Dikoreksi oleh". */
export const pencatat = (m) => [m.diisi_oleh && ['Dicatat oleh', m.diisi_oleh, m.diisi_pada], m.dikoreksi_oleh && ['Dikoreksi oleh', m.dikoreksi_oleh, m.dikoreksi_pada]].filter(Boolean).map(([l, n, w]) => `${l}: ${n}${w ? ` • ${waktuCatat(w)}` : ''}`);

/** Ringkasan siap tempel di WhatsApp. */
export function teksWA(db, tanggal) {
  const petugas = petugasMalam(db, tanggal), r = rekapMalam(db, petugas), m = malamRonda(db, tanggal), satu = (s) => String(s).replace(/\s+/g, ' ').trim();
  const bagian = (emoji, judul, status) => { const d = petugas.filter((p) => (p.status || '') === status); return d.length ? `${emoji} *${judul} (${d.length})*\n${d.map((p, i) => `${i + 1}. ${namaRumah(p.nama, p.warga?.no_rumah)}${p.ketua ? ' - Ketua' : ''}${status === 'Kompensasi' ? ` - ${rp(p.nominal)}` : ''}${p.catatan ? ` _(${satu(p.catatan)})_` : ''}`).join('\n')}` : ''; };
  return [`*LAPORAN RONDA ${malamHari(tanggal).toUpperCase()}*\n${db.settings.kop_nama}, ${db.settings.kop_blok}\nGroup ${grupPada(db, tanggal)} • ${tglHari(tanggal)}`,
    bagian('✅', 'Hadir', 'Hadir'), bagian('💰', 'Kompensasi', 'Kompensasi'), bagian('🤒', 'Sakit', 'Sakit'), bagian('💼', 'Izin Kerja', 'Izin Kerja'), bagian('❌', 'Alfa', 'Alfa'), bagian('⏳', 'Belum diisi', ''),
    `*Total kompensasi: ${r.kompensasi.length ? `${r.rumus} = ${rp(r.total)}` : rp(0)}*`, m.catatan_umum && `📝 *Catatan:* ${m.catatan_umum.trim()}`, [...pencatat(m), 'blokc.adiputra.org'].join('\n')].filter(Boolean).join('\n\n');
}
