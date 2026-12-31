"""Ubah file Backup Penuh (JSON) menjadi SQL untuk memulihkan data di proyek Supabase baru.

    python alat/pulihkan-dari-json.py "D:\\Cadangan\\backup-penuh-blokc-2027-03-12.json"

Hasilnya supabase/hasil-restore.sql (tidak ikut Git). Jalankan di SQL Editor setelah supabase/schema.sql.
Backup besar dipecah menjadi hasil-restore-1-dari-3.sql dan seterusnya; jalankan berurutan. Datanya baru ditulis
di bagian terakhir dalam satu transaksi, jadi bila ada yang gagal tidak ada data yang berubah.

--timpa   izinkan menimpa database yang sudah berisi catatan lain. Tanpa ini SQL-nya menolak berjalan di sana.
Tidak butuh pustaka tambahan dan tidak terhubung ke internet.
"""
import argparse, hashlib, json, re, sys
from pathlib import Path

HASIL = Path(__file__).resolve().parent.parent / 'supabase'
FORMAT, VERSI = 'blokc-backup-penuh', (1, 2)   # versi 1: akun masih di tabel.profiles
# Tabel baru wajib ditambahkan di TABEL, HAPUS, dan ISI. Backup yang memuat tabel di luar daftar ini ditolak, supaya tidak ada yang hilang diam-diam.
TABEL = ['settings', 'warga', 'rincian_ipl', 'ipl_pembayaran', 'ipl_tidak_wajib', 'kewajiban', 'tutup_buku', 'ronda_anggota', 'ronda_jadwal',
         'ronda_absensi', 'transaksi', 'ronda_malam', 'ronda_setoran', 'ronda_poster', 'ronda_pengaturan', 'struktur_pengurus', 'dokumen_pbb', 'kegiatan', 'video',
         'catatan_pengurus', 'audit_logs']
# Tabel yang belum ada saat backup lama dibuat: dianggap kosong, atau diisi nilai bawaan. Berkas PDF Data PBB tidak ikut di JSON, jadi perlu diunggah ulang.
TABEL_SUSULAN = {'dokumen_pbb': [], 'catatan_pengurus': [], 'ronda_pengaturan': [{'id': 1}]}
# SQL Editor Supabase membatasi ukuran satu kali Run (sekitar 1 MB, termasuk tanda kutip yang digandakan browser).
MAKS_BAGIAN, POTONG = 550_000, 40_000

# Tabel yang merujuk dihapus lebih dulu.
HAPUS = '''
  delete from public.audit_logs;
  delete from public.catatan_pengurus;
  delete from public.video;
  delete from public.kegiatan;
  delete from public.dokumen_pbb;
  delete from public.struktur_pengurus;
  delete from public.ronda_poster;
  delete from public.ronda_pengaturan;
  delete from public.ronda_setoran;   -- merujuk ronda_absensi
  delete from public.ronda_malam;
  delete from public.transaksi;   -- merujuk kewajiban dan ronda_absensi (kompensasi susulan)
  delete from public.ronda_absensi;   -- merujuk ronda_anggota
  delete from public.ronda_jadwal;
  delete from public.ronda_anggota;   -- merujuk warga
  delete from public.tutup_buku;
  delete from public.kewajiban;
  delete from public.ipl_pembayaran;   -- merujuk warga
  delete from public.ipl_tidak_wajib;   -- merujuk warga
  delete from public.rincian_ipl;
  delete from public.warga;
  delete from public.settings s using jsonb_array_elements(d #> '{tabel,settings}') e where s.kunci = e ->> 'kunci';   -- kunci baru dari schema.sql dipertahankan
'''

# Tabel yang dirujuk diisi lebih dulu. __KOLOM__ diganti nama kolom yang ada di backup.
ISI = {
    'settings': "insert into public.settings (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.settings, d #> '{tabel,settings}');",
    'warga': "insert into public.warga (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.warga, d #> '{tabel,warga}');",
    'rincian_ipl': "insert into public.rincian_ipl (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.rincian_ipl, d #> '{tabel,rincian_ipl}');",
    'ipl_pembayaran': "insert into public.ipl_pembayaran (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ipl_pembayaran, d #> '{tabel,ipl_pembayaran}');",
    'ipl_tidak_wajib': "insert into public.ipl_tidak_wajib (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ipl_tidak_wajib, d #> '{tabel,ipl_tidak_wajib}');",
    'kewajiban': "insert into public.kewajiban (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.kewajiban, d #> '{tabel,kewajiban}');",
    'tutup_buku': "insert into public.tutup_buku (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.tutup_buku, d #> '{tabel,tutup_buku}');",
    'ronda_anggota': "insert into public.ronda_anggota (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ronda_anggota, d #> '{tabel,ronda_anggota}');",
    'ronda_jadwal': "insert into public.ronda_jadwal (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ronda_jadwal, d #> '{tabel,ronda_jadwal}');",
    'ronda_absensi': "insert into public.ronda_absensi (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ronda_absensi, d #> '{tabel,ronda_absensi}');",
    'transaksi': "insert into public.transaksi (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.transaksi, d #> '{tabel,transaksi}');",
    'ronda_malam': "insert into public.ronda_malam (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ronda_malam, d #> '{tabel,ronda_malam}');",
    'ronda_setoran': "insert into public.ronda_setoran (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ronda_setoran, d #> '{tabel,ronda_setoran}');",
    'ronda_poster': "insert into public.ronda_poster (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ronda_poster, d #> '{tabel,ronda_poster}');",
    'ronda_pengaturan': "insert into public.ronda_pengaturan (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.ronda_pengaturan, d #> '{tabel,ronda_pengaturan}');",
    'struktur_pengurus': "insert into public.struktur_pengurus (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.struktur_pengurus, d #> '{tabel,struktur_pengurus}');",
    'dokumen_pbb': "insert into public.dokumen_pbb (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.dokumen_pbb, d #> '{tabel,dokumen_pbb}');",
    'kegiatan': "insert into public.kegiatan (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.kegiatan, d #> '{tabel,kegiatan}');",
    'video': "insert into public.video (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.video, d #> '{tabel,video}');",
    'catatan_pengurus': "insert into public.catatan_pengurus (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.catatan_pengurus, d #> '{tabel,catatan_pengurus}');",
    'audit_logs': "insert into public.audit_logs (__KOLOM__) overriding system value select __KOLOM__ from jsonb_populate_recordset(null::public.audit_logs, d #> '{tabel,audit_logs}');",
}

RESTORE = '''
do $pulih$
declare
  c_timpa constant boolean := __TIMPA__;
  d jsonb; v_teks text; v_asing int; v_lain int; v_sama int; v_maks bigint; v_kini bigint;
begin
  if to_regprocedure('public.ekspor_backup_penuh()') is null then raise exception 'Jalankan supabase/schema.sql terbaru terlebih dahulu.'; end if;
  select string_agg(b.teks, '' order by b.urut) into v_teks from privat.bahan_restore b where b.sidik = '__SIDIK__';
  if md5(coalesce(v_teks, '')) <> '__SIDIK__' then raise exception 'Bahan restore belum lengkap. Jalankan semua bagian file berurutan, mulai dari bagian 1.'; end if;
  d := v_teks::jsonb;
  lock table __KUNCI__ in share row exclusive mode;

  -- Pengaman: catatan yang tidak ada di backup berarti database ini sudah dipakai. Proyek baru hanya berisi catatan Keamanan (akun, PIN).
  select count(*) filter (where b.id is null), count(*) filter (where b.id is null and a.modul <> 'Keamanan'), count(b.id) into v_asing, v_lain, v_sama
    from public.audit_logs a left join jsonb_populate_recordset(null::public.audit_logs, d #> '{tabel,audit_logs}') b on b.id = a.id and b.waktu = a.waktu and b.ringkasan = a.ringkasan;
  if not c_timpa and (v_lain > 0 or (v_asing > 0 and v_sama > 0)) then
    raise exception 'DIBATALKAN: database ini punya % catatan yang tidak ada di backup, jadi datanya akan hilang bila ditimpa. Pastikan ini proyek yang benar. Bila memang ingin menimpanya, buat ulang file ini dengan --timpa.', v_asing;
  end if;

  -- Kosongkan isi lama dan data bawaan schema.sql. Pengaturan ditimpa per kunci.
  alter table public.audit_logs disable trigger user;
__HAPUS__
  -- Isi ulang dengan ID asli.
__ISI__
  alter table public.audit_logs enable trigger user;

  -- Penghitung: melanjutkan nomor terakhir, tidak pernah mundur.
  select max(substring(p.no_kuitansi from '([0-9]+)$')::bigint) into v_maks from public.ipl_pembayaran p;
  select case when s.is_called then s.last_value end into v_kini from public.kuitansi_seq s;
  v_maks := greatest(v_maks, v_kini, case when (d #>> '{sequence,kuitansi_seq,terpakai}')::boolean then (d #>> '{sequence,kuitansi_seq,nilai}')::bigint end);
  perform setval('public.kuitansi_seq', coalesce(v_maks, 1), v_maks is not null);
  select max(a.id) into v_maks from public.audit_logs a;
  v_maks := greatest(v_maks, case when (d #>> '{sequence,audit_logs_id_seq,terpakai}')::boolean then (d #>> '{sequence,audit_logs_id_seq,nilai}')::bigint end);
  perform setval('public.audit_logs_id_seq', coalesce(v_maks, 1), v_maks is not null);
end $pulih$;
drop table privat.bahan_restore;
commit;

-- HASIL (hanya membaca). Semua baris harus bertuliskan OK.
select x.bagian, x.di_backup, x.di_database, case when x.di_database = x.di_backup or (x.bagian = 'settings' and x.di_database > x.di_backup) then 'OK' else 'PERIKSA' end as hasil from (
  __HITUNG__
) x order by x.no;
'''


def berhenti(pesan):
    sys.exit('GAGAL: ' + pesan)


def tidak_wajib_lama(d):
    """Backup sebelum migrasi-ipl-tidak-wajib.sql: susun tanda kuning dari aturan lama, sama dengan penyalinan di migrasi itu."""
    t, hasil = d['tabel'], []
    lunas = {(i.get('warga_id'), i.get('bulan')) for i in t.get('ipl_pembayaran') or [] if not i.get('dibatalkan_pada')}
    for w in t.get('warga') or []:
        aktif, n = w.get('status') == 'Aktif', 2027 * 12
        akhir = w.get('mulai_ipl') or '2027-01' if aktif else '2028-01'
        while (b := f'{n // 12}-{n % 12 + 1:02d}') < akhir:
            if (w['id'], b) not in lunas:
                hasil.append({'warga_id': w['id'], 'bulan': b, 'keterangan': 'Belum menempati rumah' if aktif else 'Rumah kosong' if w['status'] == 'Kosong' else 'Sudah pindah',
                              'dicatat_oleh': 'Sistem', 'dibuat_pada': d.get('diekspor_pada'), 'diubah_oleh': ''})
            n += 1
    return hasil


def baca(berkas):
    try:
        d = json.loads(Path(berkas).read_text(encoding='utf-8-sig'))
    except FileNotFoundError:
        berhenti(f'File {berkas} tidak ditemukan.')
    except (UnicodeDecodeError, json.JSONDecodeError):
        berhenti('File ini rusak atau terpotong. Pakai file backup lain.')
    if not isinstance(d, dict) or d.get('format') != FORMAT:
        berhenti('Ini bukan file Backup Penuh (JSON) dari portal.')
    if d.get('versi') not in VERSI:
        berhenti(f'Versi backup {d.get("versi")} tidak dikenal skrip ini. Pakai alat/ dari versi portal yang sama.')
    if d.get('sumber') != 'supabase':
        berhenti('File ini berasal dari Mode Uji Coba atau Mode Preview, bukan data asli.')
    lama = isinstance(d.get('tabel'), dict) and 'ipl_tidak_wajib' not in d.get('daftar_tabel', [])
    if lama and 'ipl_tidak_wajib' not in d['tabel']:
        d['tabel']['ipl_tidak_wajib'] = tidak_wajib_lama(d)
    for t in TABEL_SUSULAN:
        if t not in d.get('daftar_tabel', []) and isinstance(d.get('tabel'), dict):
            d['tabel'].setdefault(t, TABEL_SUSULAN[t])
    kurang = [t for t in TABEL if not isinstance(d.get('tabel', {}).get(t), list)]
    if kurang or 'kuitansi_seq' not in d.get('sequence', {}):
        berhenti('Isi backup tidak lengkap: ' + (', '.join(kurang) or 'nomor kuitansi'))
    asing = sorted((set(d['tabel']) | set(d.get('daftar_tabel', []))) - set(TABEL) - {'profiles'})
    if asing:
        berhenti('Backup memuat tabel yang belum dikenal skrip ini: ' + ', '.join(asing) + '. Tambahkan di TABEL, HAPUS, dan ISI, atau pakai alat/ dari versi portal yang sama.')
    if 'akun_pengurus' not in d:
        d['akun_pengurus'] = [{'username': a['username'], 'nama': a['nama'], 'peran': a['peran'], 'izin': a.get('permissions')} for a in d['tabel'].get('profiles', [])]
    if lama:   # izin ini belum ada saat backup dibuat; bawaannya hanya untuk bendahara
        for a in d['akun_pengurus']:
            if a['peran'] == 'bendahara' and a.get('izin') is not None and 'ipl_tidak_wajib' not in a['izin']:
                a['izin'] = [*a['izin'], 'ipl_tidak_wajib']
    return d


def kolom(baris, tabel):
    nama = sorted({k for b in baris for k in b})
    if any(not re.fullmatch('[a-z_][a-z0-9_]*', k) for k in nama):
        berhenti(f'Nama kolom di tabel {tabel} tidak wajar.')
    return ', '.join(nama)


def kutip(v):
    return "'" + re.sub(r'\s+', ' ', str(v or '')).replace("'", "''") + "'"


def larik(izin):
    return 'array[' + ', '.join(map(kutip, izin)) + ']::text[]'


def perintah_akun(akun):
    """Akun login tidak bisa dipindahkan (password ada di Supabase Auth), jadi hanya ditulis sebagai komentar siap salin."""
    b = ['', '-- ' + '=' * 69, '-- AKUN PENGURUS: tidak dipulihkan otomatis karena password tidak ikut dicadangkan.',
         '-- Salin baris yang akunnya belum dibuat tanpa tanda -- di depannya, ganti password (minimal 8 huruf) dan jabatannya, lalu Run.',
         '-- Backup tidak mencatat jabatan dan status aktif. Lewati akun orang yang sudah tidak bertugas.']
    urut = {'master_admin': 0, 'bendahara': 1, 'rt': 2}
    for a in sorted(akun, key=lambda a: (urut.get(a['peran'], 3), a['username'])):
        u, izin, tipe = kutip(a['username']), a.get('izin'), kutip(a['peran'])
        b += ['--', f'-- {u[1:-1]} | tipe {tipe[1:-1]} | izin: {kutip(", ".join(izin))[1:-1] if izin else "bawaan tipe" if izin is None else "tidak ada"}']
        if a['peran'] in urut:
            b.append(f"--   select public.setup_akun_staff({u}, 'GANTI-PASSWORD-INI', {kutip(a.get('nama'))}, {tipe});")
            if a['peran'] != 'master_admin' and izin is not None:
                b.append(f"--   update public.profiles set permissions = {larik(izin)} where username = {u};")
        else:
            b.append(f"--   select privat.tulis_akun({u}, {kutip(a.get('nama'))}, 'pengurus', 'GANTI-PASSWORD-INI', {kutip(a['username'] + '@kb7.adiputra.org')}, 'GANTI-JABATAN-INI', {larik(izin or [])});")
    return '\n'.join(b + ['-- ' + '=' * 69, ''])


def potong(teks):
    """Potongan teks paling besar POTONG byte, dikelompokkan per bagian paling besar MAKS_BAGIAN byte."""
    potongan, i = [], 0
    while i < len(teks):
        n = POTONG
        while len(teks[i:i + n].encode()) > POTONG:
            n = n * 3 // 4
        potongan.append(teks[i:i + n])
        i += n
    bagian, ukuran = [[]], 0
    for no, p in enumerate(potongan):
        besar = len(json.dumps(p, ensure_ascii=False).encode())   # ukuran setelah dikirim browser
        if bagian[-1] and ukuran + besar > MAKS_BAGIAN:
            bagian.append([])
            ukuran = 0
        bagian[-1].append((no, p))
        ukuran += besar
    return bagian


def susun(d, timpa):
    tabel = d['tabel']
    teks = json.dumps({'tabel': {t: tabel[t] for t in TABEL}, 'sequence': d['sequence']}, ensure_ascii=False, separators=(',', ':'))
    sidik, tanda = hashlib.md5(teks.encode()).hexdigest(), 'b'
    while f'${tanda}$' in teks or f'${tanda}' in teks:
        tanda += 'x'
    hitung = '\n  union all '.join(f"select {i} no, '{t}' bagian, {len(tabel[t])}::bigint di_backup, (select count(*) from public.{t}) di_database" for i, t in enumerate(TABEL))
    akhir = RESTORE.replace('__TIMPA__', str(timpa).lower())
    akhir = akhir.replace('__KUNCI__', ', '.join('public.' + t for t in TABEL)).replace('__HAPUS__', HAPUS.strip('\n'))
    akhir = akhir.replace('__ISI__', '\n'.join('  ' + ISI[t].replace('__KOLOM__', kolom(tabel[t], t)) if tabel[t] else f'  -- {t}: kosong di backup' for t in TABEL))
    akhir = akhir.replace('__SIDIK__', sidik).replace('__HITUNG__', hitung)
    bagian, hasil = potong(teks), []
    for k, isi in enumerate(bagian, 1):
        nama = 'hasil-restore.sql' if len(bagian) == 1 else f'hasil-restore-{k}-dari-{len(bagian)}.sql'
        s = [f'-- {nama}: PEMULIHAN DATA PORTAL BLOK C dari backup {d.get("diekspor_pada", "")}. BERISI DATA PRIBADI WARGA, jangan dibagikan.',
             '-- Hanya untuk proyek Supabase baru yang sudah menjalankan supabase/schema.sql.' + (f' Bagian {k} dari {len(bagian)}, jalankan berurutan.' if len(bagian) > 1 else '')]
        s += ['begin;', 'set local statement_timeout = 0;',
              'create table if not exists privat.bahan_restore (sidik text, urut integer, teks text not null, primary key (sidik, urut));',
              'revoke all on privat.bahan_restore from public, anon, authenticated;',
              'insert into privat.bahan_restore (sidik, urut, teks) values']
        s.append(',\n'.join(f"('{sidik}', {no}, ${tanda}${p}${tanda}$)" for no, p in isi) + '\non conflict (sidik, urut) do update set teks = excluded.teks;')
        s.append(akhir + perintah_akun(d['akun_pengurus']) if k == len(bagian) else f"commit;\nselect 'Bagian {k} dari {len(bagian)} tersimpan. Data belum berubah. Lanjutkan ke bagian {k + 1}.' as hasil;\n")
        hasil.append((nama, '\n'.join(s)))
    return hasil


def utama():
    a = argparse.ArgumentParser(description='Ubah Backup Penuh (JSON) menjadi SQL pemulihan.')
    a.add_argument('berkas', help='file backup-penuh-blokc-*.json')
    a.add_argument('--timpa', action='store_true', help='izinkan menimpa database yang sudah dipakai')
    p = a.parse_args()
    d = baca(p.berkas)
    HASIL.mkdir(exist_ok=True)
    for lama in [HASIL / 'hasil-restore.sql', *HASIL.glob('hasil-restore-*-dari-*.sql')]:   # sisa hasil sebelumnya
        lama.unlink(missing_ok=True)
    hasil = susun(d, p.timpa)
    for nama, isi in hasil:
        (HASIL / nama).write_text(isi, encoding='utf-8', newline='\n')
    print(f'Backup {d.get("diekspor_pada")}: ' + ', '.join(f'{t} {len(d["tabel"][t])}' for t in TABEL))
    print('Jalankan di SQL Editor proyek baru, setelah schema.sql' + (', berurutan:' if len(hasil) > 1 else ':'))
    for nama, isi in hasil:
        print(f'  supabase/{nama} ({len(isi.encode()) // 1024 + 1} KB)')
    print('Daftar akun pengurus ada di bagian paling bawah file ' + hasil[-1][0] + '. Hapus file ini setelah selesai: isinya data pribadi warga.')


if __name__ == '__main__':
    utama()
