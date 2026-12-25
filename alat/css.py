"""Buat css/tailwind.css dari kelas yang dipakai di index.html dan js/. Dipanggil otomatis oleh alat/versi.py.

    python alat/css.py

Memakai program resmi Tailwind (tanpa Node). Sekali unduh ke alat/.tailwind/ (tidak ikut Git), lalu
sidik SHA-256-nya diperiksa setiap kali dipakai.
"""
import hashlib, platform, subprocess, sys, tempfile, urllib.request
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
HASIL = AKAR / 'css' / 'tailwind.css'
VERSI = 'v3.4.17'
PROGRAM = {
    ('Windows', 'AMD64'): ('tailwindcss-windows-x64.exe', '67f1c5e3f5a03406a7bf5badf5ada09b79f3ae78ec43450c15f7e983068da346'),
    ('Linux', 'x86_64'): ('tailwindcss-linux-x64', '7d24f7fa191d2193b78cd5f5a42a6093e14409521908529f42d80b11fde1f1d4'),
    ('Darwin', 'arm64'): ('tailwindcss-macos-arm64', 'a1d0c7985759accca0bf12e51ac1dcbf0f6cf2fffb62e6e0f62d091c477a10a3'),
}


def program():
    kunci = (platform.system(), platform.machine())
    if kunci not in PROGRAM:
        sys.exit(f'Program Tailwind untuk {kunci} belum didaftarkan di alat/css.py.')
    nama, sidik = PROGRAM[kunci]
    p = AKAR / 'alat' / '.tailwind' / nama
    if not p.exists():
        p.parent.mkdir(exist_ok=True)
        print(f'Mengunduh Tailwind {VERSI}...')
        isi = urllib.request.urlopen(f'https://github.com/tailwindlabs/tailwindcss/releases/download/{VERSI}/{nama}').read()
        if hashlib.sha256(isi).hexdigest() != sidik:
            sys.exit('Sidik program Tailwind tidak cocok. Unduhan dibatalkan.')
        p.write_bytes(isi)
        p.chmod(0o755)
    elif hashlib.sha256(p.read_bytes()).hexdigest() != sidik:
        sys.exit(f'Sidik {p} tidak cocok. Hapus berkas itu lalu coba lagi.')
    return p


def bangun():
    """Isi css/tailwind.css terbaru."""
    with tempfile.TemporaryDirectory() as d:
        masuk, keluar = Path(d, 'masuk.css'), Path(d, 'keluar.css')
        masuk.write_text('@tailwind base;\n@tailwind components;\n@tailwind utilities;\n', encoding='utf-8')
        h = subprocess.run([program(), '-c', 'alat/tailwind.config.js', '-i', masuk, '-o', keluar, '--minify'], cwd=AKAR, capture_output=True, text=True, encoding='utf-8')
        if h.returncode or not keluar.exists():
            sys.exit('Tailwind gagal:\n' + h.stderr)
        return keluar.read_bytes().rstrip() + b'\n'


if __name__ == '__main__':
    HASIL.write_bytes(bangun())
    print(f'css/tailwind.css: {HASIL.stat().st_size} byte.')
