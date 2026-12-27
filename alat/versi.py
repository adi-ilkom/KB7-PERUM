"""Naikkan nomor versi portal (cache-busting). Jalankan dari mana saja sebelum commit:

    python alat/versi.py         naikkan versi, lalu pasang ke semua berkas
    python alat/versi.py --cek   hanya memeriksa, keluar 1 bila ada yang tidak seragam

Versi berbentuk TTTTBBHH-N (tanggal WIB). Sumbernya <meta name="versi"> di index.html; nomor yang sama
dipasang sebagai ?v= pada CSS/JS lokal di index.html dan semua import antarmodul di js/, serta menjadi
nama cache di sw.js. css/tailwind.css ikut dibuat ulang (alat/css.py), lalu css/lawas.css (alat/css_lawas.py).
Semua import WAJIB memakai nomor yang sama, karena alamat berbeda dianggap modul berbeda oleh browser.
"""
import re, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import css, css_lawas

AKAR = Path(__file__).resolve().parent.parent
INDEX = AKAR / 'index.html'
SW = AKAR / 'sw.js'
META = re.compile(r'(<meta name="versi" content=")([^"]*)(")')
VERSI_SW = re.compile(r"(const VERSI = ')([^']*)(')")
ASET = re.compile(r'((?:href|src)=")((?:css|js)/[^"?]+\.(?:css|js))(\?v=[^"]*)?(")')
IMPOR = re.compile(r'''((?:\bfrom|\bimport)\s*\(?\s*)(['"])(\.{1,2}/[^'"?]+\.js)(\?v=[^'"]*)?\2''')


def baca(p):
    return p.read_bytes().decode('utf-8')


def pasang(p, teks, versi):
    if p == INDEX:
        teks = META.sub(lambda m: m[1] + versi + m[3], teks)
        return ASET.sub(lambda m: f'{m[1]}{m[2]}?v={versi}{m[4]}', teks)
    if p == SW:
        return VERSI_SW.sub(lambda m: m[1] + versi + m[3], teks)
    return IMPOR.sub(lambda m: f'{m[1]}{m[2]}{m[3]}?v={versi}{m[2]}', teks)


def berikutnya(lama):
    hari = datetime.now(timezone(timedelta(hours=7))).strftime('%Y%m%d')
    m = re.fullmatch(r'(\d{8})-(\d+)', lama)
    # Selalu naik, walaupun jam komputer mundur: browser hanya menerima versi yang lebih besar.
    return f'{m[1]}-{int(m[2]) + 1}' if m and m[1] >= hari else f'{hari}-1'


def utama():
    m = META.search(baca(INDEX))
    if not m:
        sys.exit('index.html tidak punya <meta name="versi">.')
    cek = '--cek' in sys.argv[1:]
    versi = m[2] if cek else berikutnya(m[2])
    berkas = [INDEX, SW, *(p for p in sorted((AKAR / 'js').rglob('*.js')) if '.asli.' not in p.name)]
    beda = []
    gaya = css.bangun()
    if not css.HASIL.exists() or css.HASIL.read_bytes().replace(b'\r\n', b'\n') != gaya:
        beda.append('css/tailwind.css')
        if not cek:
            css.HASIL.write_bytes(gaya)
    lama = css_lawas.bangun(gaya)
    if not css_lawas.HASIL.exists() or css_lawas.HASIL.read_bytes().replace(b'\r\n', b'\n') != lama:
        beda.append('css/lawas.css')
        if not cek:
            css_lawas.HASIL.write_bytes(lama)
    for p in berkas:
        lama = baca(p)
        baru = pasang(p, lama, versi)
        if baru != lama:
            beda.append(p.relative_to(AKAR).as_posix())
            if not cek:
                p.write_bytes(baru.encode('utf-8'))
    if cek and beda:
        sys.exit(f'Versi {versi} belum seragam atau belum terbaru di: ' + ', '.join(beda))
    print(f'Versi {versi} seragam.' if cek else f'Versi {m[2] or "-"} menjadi {versi} ({len(beda)} berkas).')


utama()
