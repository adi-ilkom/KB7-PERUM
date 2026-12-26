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
FORMAT, VERSI = 'blokc-backup-penuh', 1
# Urutan pengisian: tabel yang dirujuk lebih dulu.
TABEL = ['settings', 'warga', 'rincian_ipl', 'ipl_pembayaran', 'kewajiban', 'transaksi', 'tutup_buku', 'ronda_anggota', 'ronda_jadwal',
         'ronda_absensi', 'ronda_malam', 'ronda_setoran', 'ronda_poster', 'struktur_pengurus', 'kegiatan', 'video', 'audit_logs']
# SQL Editor Supabase membatasi ukuran satu kali Run (sekitar 1 MB, termasuk tanda kutip yang digandakan browser).
MAKS_BAGIAN, POTONG = 550_000, 40_000

RESTORE = '''
do $pulih$
declare
  c_timpa constant boolean := __TIMPA__;
  c_tabel constant text[] := array[__TABEL__];
  d jsonb; v_teks text; t text; v_kolom text; v_asing int; v_lain int; v_sama int; v_maks bigint; v_kini bigint; i int;
begin
  if to_regprocedure('public.ekspor_backup_penuh()') is null then raise exception 'Jalankan supabase/schema.sql terbaru terlebih dahulu.'; end if;
  select string_agg(b.teks, '' order by b.urut) into v_teks from privat.bahan_restore b where b.sidik = '__SIDIK__';
  if md5(coalesce(v_teks, '')) <> '__SIDIK__' then raise exception 'Bahan restore belum lengkap. Jalankan semua bagian file berurutan, mulai dari bagian 1.'; end if;
  d := v_teks::jsonb;
  foreach t in array c_tabel loop execute format('lock table public.%I in share row exclusive mode', t); end loop;

  -- Pengaman: catatan yang tidak ada di backup berarti database ini sudah dipakai. Proyek baru hanya berisi catatan Keamanan (akun, PIN).
  select count(*) filter (where b.id is null), count(*) filter (where b.id is null and a.modul <> 'Keamanan'), count(b.id) into v_asing, v_lain, v_sama
    from public.audit_logs a left join jsonb_populate_recordset(null::public.audit_logs, d #> '{tabel,audit_logs}') b on b.id = a.id and b.waktu = a.waktu and b.ringkasan = a.ringkasan;
  if not c_timpa and (v_lain > 0 or (v_asing > 0 and v_sama > 0)) then
    raise exception 'DIBATALKAN: database ini punya % catatan yang tidak ada di backup, jadi datanya akan hilang bila ditimpa. Pastikan ini proyek yang benar. Bila memang ingin menimpanya, buat ulang file ini dengan --timpa.', v_asing;
  end if;

  -- Kosongkan isi lama dan data bawaan schema.sql. Pengaturan ditimpa per kunci.
  alter table public.audit_logs disable trigger user;
  for i in reverse array_length(c_tabel, 1)..1 loop
    if c_tabel[i] <> 'settings' then execute format('delete from public.%I', c_tabel[i]); end if;
  end loop;
  foreach t in array c_tabel loop
    select string_agg(format('%I', x.k), ', ' order by x.k) into v_kolom from (select distinct jsonb_object_keys(e) k from jsonb_array_elements(d #> array['tabel', t]) e) x;
    if v_kolom is null then continue; end if;
    select x.k into v_teks from (select distinct jsonb_object_keys(e) k from jsonb_array_elements(d #> array['tabel', t]) e) x
      where not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t and c.column_name = x.k) limit 1;
    if found then raise exception 'Kolom %.% tidak ada di database ini. Jalankan supabase/schema.sql terbaru terlebih dahulu.', t, v_teks; end if;
    if t = 'settings' then delete from public.settings s using jsonb_array_elements(d #> '{tabel,settings}') e where s.kunci = e ->> 'kunci'; end if;
    execute format('insert into public.%I (%s) overriding system value select %s from jsonb_populate_recordset(null::public.%I, $1)', t, v_kolom, v_kolom, t) using d #> array['tabel', t];
  end loop;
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


def baca(berkas):
    try:
        d = json.loads(Path(berkas).read_text(encoding='utf-8-sig'))
    except FileNotFoundError:
        berhenti(f'File {berkas} tidak ditemukan.')
    except (UnicodeDecodeError, json.JSONDecodeError):
        berhenti('File ini rusak atau terpotong. Pakai file backup lain.')
    if not isinstance(d, dict) or d.get('format') != FORMAT:
        berhenti('Ini bukan file Backup Penuh (JSON) dari portal.')
    if d.get('versi') != VERSI:
        berhenti(f'Versi backup {d.get("versi")} tidak dikenal skrip ini. Pakai alat/ dari versi portal yang sama.')
    if d.get('sumber') != 'supabase':
        berhenti('File ini berasal dari Mode Uji Coba atau Mode Preview, bukan data asli.')
    kurang = [t for t in TABEL if not isinstance(d.get('tabel', {}).get(t), list)]
    if kurang or 'kuitansi_seq' not in d.get('sequence', {}):
        berhenti('Isi backup tidak lengkap: ' + (', '.join(kurang) or 'nomor kuitansi'))
    return d


def kutip(v):
    return "'" + re.sub(r'\s+', ' ', str(v or '')).replace("'", "''") + "'"


def larik(izin):
    return 'array[' + ', '.join(map(kutip, izin)) + ']::text[]'


def perintah_akun(akun):
    """Akun login tidak bisa dipindahkan (password ada di Supabase Auth), jadi hanya ditulis sebagai komentar siap salin."""
    b = ['', '-- ' + '=' * 69, '-- AKUN PENGURUS: tidak dipulihkan otomatis karena password tidak ikut dicadangkan.',
         '-- Salin baris yang akunnya belum dibuat tanpa tanda -- di depannya, ganti passwordnya (minimal 8 huruf), lalu Run.']
    urut = {'master_admin': 0, 'bendahara': 1, 'rt': 2}
    for a in sorted(akun, key=lambda a: (urut.get(a['peran'], 3), a['username'])):
        u, izin = kutip(a['username']), a.get('permissions')
        b += ['--', f'-- {re.sub(chr(92) + "s+", " ", a["username"])} | tipe {a["peran"]} | izin: {", ".join(izin) if izin else "bawaan tipe"} | {"aktif" if a.get("aktif") else "NONAKTIF"}']
        if a['peran'] in urut:
            b.append(f"--   select public.setup_akun_staff({u}, 'GANTI-PASSWORD-INI', {kutip(a.get('nama'))}, {kutip(a['peran'])});")
            if a['peran'] != 'master_admin' and (izin is not None or a.get('jabatan')):
                b.append(f"--   update public.profiles set jabatan = {kutip(a.get('jabatan'))}, permissions = {larik(izin) if izin is not None else 'null'} where username = {u};")
        else:
            b.append(f"--   select privat.tulis_akun({u}, {kutip(a.get('nama'))}, 'pengurus', 'GANTI-PASSWORD-INI', {kutip(a['username'] + '@kb7.adiputra.org')}, {kutip(a.get('jabatan'))}, {larik(izin or [])});")
        if not a.get('aktif'):
            b.append(f'--   update public.profiles set aktif = false where username = {u};')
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
    akhir = RESTORE.replace('__TIMPA__', str(timpa).lower()).replace('__TABEL__', ','.join(f"'{t}'" for t in TABEL)).replace('__SIDIK__', sidik).replace('__HITUNG__', hitung)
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
        s.append(akhir + perintah_akun(d['tabel'].get('profiles', [])) if k == len(bagian) else f"commit;\nselect 'Bagian {k} dari {len(bagian)} tersimpan. Data belum berubah. Lanjutkan ke bagian {k + 1}.' as hasil;\n")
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
