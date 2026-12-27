"""Buat css/lawas.css: salinan css/app.css + css/tailwind.css untuk browser lama (acuan Chrome 80). Dipanggil otomatis oleh alat/versi.py.

Hanya browser yang gagal tes fitur di js/awal.js yang memuatnya, sesudah kedua berkas aslinya; browser modern tidak pernah mengunduhnya.
Setiap aturan ditulis ulang dengan bentuk lama yang sama artinya (inset, dvh, :is, :where, padding-inline, color-mix, dan lain-lain).
Yang tidak bisa ditulis dengan CSS lama, yaitu :has() dan gap pada flex, diserahkan ke js/lawas-tata.js lewat daftar di --lawas-ada dan --lawas-sela.
"""
import base64, json, re
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
HASIL = AKAR / 'css' / 'lawas.css'
TEMA = ['hijau', 'merah', 'ungu', 'emas']
# Padanan color-mix() untuk browser yang belum mengenalnya, menurut isinya.
CAMPUR = {'var(--focus-ring) 38%,transparent': 'var(--focus-ring)', 'var(--p-aktif) 42%,transparent': 'rgb(0 0 0/.24)', 'var(--w) 14%,var(--kartu)': 'var(--halus)'}
# Gaya bawaan <dialog> modal di browser modern; browser lama menaruhnya di dalam halaman sehingga membukanya menggulir layar.
DIALOG = 'dialog{position:fixed;top:0;right:0;bottom:0;left:0;height:-webkit-fit-content;height:fit-content;max-width:calc(100% - 6px - 2em);max-height:calc(100% - 6px - 2em)}'
# Chrome di bawah 84: tidak ada gap pada flex (diganti margin oleh js/lawas-tata.js) dan <button> tidak bisa menjadi grid.
TAMBAHAN = '''@supports (not (appearance:none)) and (not (inset:0)){
.tombol-menu{display:flex;flex-direction:column;align-items:center;justify-content:center}
.tombol-ikon{display:inline-flex;align-items:center;justify-content:center}
.rincian-kepala.rincian-kepala{display:block;position:relative;padding-left:58px}
.rapat .rincian-kepala.rincian-kepala{padding-left:50px}
.rincian-ikon{position:absolute;left:12px;top:50%;transform:translateY(-50%)}
.rapat .rincian-ikon{left:9px}
.rincian-judul,.rincian-sub{display:block}
.rincian-tanda{position:absolute;right:14px;bottom:11px}
.rapat .rincian-tanda{right:12px;bottom:4px}
.rapat .rincian-sub{padding-right:92px}
@media (min-width:640px){.rincian-tanda.rincian-tanda{bottom:50%;transform:translateY(50%)}}
@media (max-width:767px){.rumah{grid-template-columns:1fr min-content}}
.kepala-hal{grid-template-columns:1fr min-content!important}
.kepala-hal .aksi-hal .tombol{white-space:nowrap}
select.isian-kecil{padding-right:20px}
.subtab::-webkit-scrollbar{display:none}
}
@supports not (aspect-ratio:1){.video-gambar::before{content:"";display:block;padding-top:56.25%}.video-gambar img{position:absolute;top:0;left:0}}'''


def pecah(s, pemisah):
    """Belah di pemisah yang tidak berada di dalam kurung atau tanda kutip."""
    hasil, dalam, kutip, kini = [], 0, '', ''
    for c in s:
        if kutip:
            kutip = '' if c == kutip else kutip
        elif c in '"\'':
            kutip = c
        elif c in '([':
            dalam += 1
        elif c in ')]':
            dalam -= 1
        if c == pemisah and not dalam and not kutip:
            hasil.append(kini)
            kini = ''
        else:
            kini += c
    return [x.strip() for x in hasil + [kini] if x.strip()]


def urai(s):
    """Daftar (kepala, isi); isi berupa teks deklarasi, atau daftar lagi untuk @media dan sejenisnya."""
    hasil, i = [], 0
    while True:
        j = s.find('{', i)
        if j < 0:
            return hasil
        k, dalam = j + 1, 1
        while dalam:
            dalam += {'{': 1, '}': -1}.get(s[k], 0)
            k += 1
        kepala, isi = s[i:j].strip(), s[j + 1:k - 1]
        hasil.append((kepala, urai(isi) if re.match(r'@(media|supports)', kepala) else isi))
        i = k


def kurung(s, i):
    """Posisi sesudah kurung tutup pasangan kurung buka di s[i]."""
    dalam = 0
    for k in range(i, len(s)):
        dalam += {'(': 1, ')': -1}.get(s[k], 0)
        if not dalam:
            return k + 1
    raise ValueError(s)


class Pengubah:
    def __init__(self):
        self.ada, self.sela = {}, []

    def pemilih(self, s, tanpa_garis):
        """Satu pemilih menjadi daftar pemilih lama."""
        baku = '[data-warna]:where(:not([data-warna=biru]))'
        if baku in s:
            return [y for t in TEMA for y in self.pemilih(s.replace(baku, f'[data-warna={t}]'), tanpa_garis)]
        s = s.replace('[hidden]:where(:not([hidden=until-found]))', '[hidden]')
        if ':where(' in s:
            return []   # hanya gaya dasar Tailwind yang tidak dipakai portal
        if ':is(' in s:
            i = s.index(':is(')
            k = kurung(s, i + 3)
            return [y for x in pecah(s[i + 4:k - 1], ',') for y in self.pemilih(s[:i] + x + s[k:], tanpa_garis)]
        fokus = ':focus-visible' in s
        s = s.replace(':focus-visible', ':focus')
        while ':has(' in s:
            i = s.index(':has(')
            k = kurung(s, i + 4)
            dalam, induk = s[i + 5:k - 1], s[:i].removesuffix(':not(')
            nomor = self.ada.setdefault(dalam, [len(self.ada), []])
            if induk not in nomor[1]:
                nomor[1].append(induk)
            s = f'{s[:i]}[data-ada~="{nomor[0]}"]{s[k:]}'
        if fokus and not tanpa_garis:
            s = s.replace(':root', ':root[data-papan]', 1) if s.startswith(':root') else '[data-papan] ' + s
        return [s]

    def deklarasi(self, isi):
        """(deklarasi lama, deklarasi color-mix asli, pengganti translate/rotate/scale)"""
        hasil, campur, ubah = [], [], []
        for d in pecah(isi, ';'):
            nama, _, nilai = d.partition(':')
            nama, nilai = nama.strip(), nilai.strip()
            nilai = re.sub(r'(\d*\.?\d+)dvh', r'calc(var(--dvh,1vh)*\1)', nilai)
            if 'color-mix(' in nilai:
                campur.append(f'{nama}:{nilai}')
                i = nilai.index('color-mix(')
                k = kurung(nilai, i + 9)
                nilai = nilai[:i] + CAMPUR[nilai[i + 10:k - 1].removeprefix('in srgb,')] + nilai[k:]
            v = pecah(nilai, ' ')
            sisi = re.fullmatch(r'((?:scroll-)?(?:padding|margin))-(inline|block)', nama)
            if nama in ('translate', 'rotate', 'scale'):
                ubah.append(f'{nama}({",".join(v)})')
                hasil.append(f'{nama}:{nilai}')
            elif nama == 'inset':
                a = (v + v[:1] + v[:1] + v[:1])[:4] if len(v) == 1 else v + v[:2] if len(v) == 2 else v + v[1:2] if len(v) == 3 else v
                hasil += [f'{s}:{x}' for s, x in zip(('top', 'right', 'bottom', 'left'), a)]
            elif sisi:
                a, b = ('left', 'right') if sisi[2] == 'inline' else ('top', 'bottom')
                hasil += [f'{sisi[1]}-{a}:{v[0]}', f'{sisi[1]}-{b}:{v[-1]}']
            elif nama == 'overflow' and len(v) == 2:
                hasil += [f'overflow-x:{v[0]}', f'overflow-y:{v[1]}']
            else:
                hasil.append(f'{nama}:{nilai}')
        return hasil, campur, ubah

    def tulis(self, daftar):
        o = ''
        for kepala, isi in daftar:
            if isinstance(isi, list):
                o += f'{kepala}{{{self.tulis(isi)}}}\n'
                continue
            if kepala.startswith('@'):
                o += f'{kepala}{{{isi.strip()}}}\n'
                continue
            baru, campur, ubah = self.deklarasi(isi)
            p = [y for x in pecah(kepala, ',') for y in self.pemilih(re.sub(r'\s+', ' ', x), 'outline:none' in baru)]
            if not p:
                continue
            if any(re.match(r'((row|column)-)?gap:', d) for d in baru):
                self.sela += [x for x in p if x not in self.sela]
            o += f'{",".join(p)}{{{";".join(baru)}}}\n'
            if ubah:
                o += f'@supports not (translate:0){{{",".join(p)}{{transform:{" ".join(ubah)}}}}}\n'
            if campur:
                o += f'@supports (color:color-mix(in srgb,red,red)){{{",".join(p)}{{{";".join(campur)}}}}}\n'
        return o


def bangun(tailwind):
    """Isi css/lawas.css terbaru. tailwind = isi css/tailwind.css (bytes)."""
    s = (AKAR / 'css' / 'app.css').read_text('utf-8') + '\n' + tailwind.decode('utf-8')
    u = Pengubah()
    isi = u.tulis(urai(re.sub(r'/\*.*?\*/', '', s, flags=re.S)))
    sandi = lambda x: base64.b64encode(json.dumps(x).encode()).decode()
    kepala = '/* Dibuat otomatis oleh alat/css_lawas.py. Jangan disunting; hanya untuk browser lama. */\n:focus{outline:none}\n' + DIALOG + '\n'
    daftar = f':root{{--lawas-ada:{sandi([[n, k, h] for k, (n, h) in u.ada.items()])};--lawas-sela:{sandi(u.sela)}}}\n'
    return (kepala + isi + TAMBAHAN + '\n' + daftar).encode('utf-8')


if __name__ == '__main__':
    HASIL.write_bytes(bangun((AKAR / 'css' / 'tailwind.css').read_bytes()))
    print(f'css/lawas.css: {HASIL.stat().st_size} byte.')
