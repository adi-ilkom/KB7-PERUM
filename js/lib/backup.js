// Backup Penuh (JSON): seluruh isi database beserta ID aslinya, untuk dipulihkan lewat alat/pulihkan-dari-json.py.
// Portal sengaja tidak punya tombol pemulihan, supaya data yang sedang berjalan tidak bisa tertimpa dari sini.
import { rpc, hariIni } from '../data/store.js?v=20261226-11';
import { unduhBlob } from './util.js?v=20261226-11';

export async function backupPenuh() {
  const d = await rpc('ekspor_backup_penuh');
  if (d?.format !== 'blokc-backup-penuh') throw new Error('Isi backup tidak lengkap. Coba lagi.');
  const { format, ...isi } = d, versi_aplikasi = document.querySelector('meta[name=versi]')?.content || '';
  unduhBlob(new Blob([JSON.stringify({ format, versi_aplikasi, ...isi }, null, 1)], { type: 'application/json' }), `backup-penuh-blokc-${hariIni()}.json`);
}
