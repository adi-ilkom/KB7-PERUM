"""Buat salinan pustaka luar untuk browser lama (Chrome 80, Safari 13.1) di assets/lawas/. Jalankan hanya setelah
versi pustaka di js/lib/cdn.js atau assets/pdfjs-*/ diganti:

    python alat/lawas.py

Isinya pustaka yang sama persis dan versinya sama; hanya sintaks barunya yang ditulis ulang oleh esbuild. Browser modern
tetap memakai berkas aslinya. Berkas CDN dicocokkan dengan sidik SRI di js/lib/cdn.js sebelum diolah.
"""
import base64, hashlib, io, platform, re, subprocess, sys, tarfile, tempfile, urllib.request
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
HASIL = AKAR / 'assets' / 'lawas'
ESBUILD = 'https://registry.npmjs.org/@esbuild/win32-x64/-/win32-x64-0.24.2.tgz'
SIDIK = '88642e652cb7088b3e0c77646b7d000ca09b7d464a593de921493e7aca33d05f'
# Metode yang dipakai pustaka tetapi belum ada di browser lama. Hanya ikut dimuat bersama berkas di assets/lawas/.
TAMBALAN = r'''(()=>{const g=globalThis,p=(o,n,f)=>{if(!(n in o))Object.defineProperty(o,n,{value:f,writable:true,configurable:true})};
const at=function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]};
for(const C of[Array,String,Object.getPrototypeOf(Int8Array)])p(C.prototype,"at",at);
const cari=function(f){for(let i=this.length-1;i>=0;i--)if(f(this[i],i,this))return i;return -1};
p(Array.prototype,"findLastIndex",cari);p(Array.prototype,"findLast",function(f){return this[cari.call(this,f)]});
p(String.prototype,"replaceAll",function(a,b){if(a instanceof RegExp)return this.replace(a,b);return this.replace(new RegExp(String(a).replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"g"),b)});
p(Object,"hasOwn",(o,k)=>Object.prototype.hasOwnProperty.call(o,k));
p(g,"structuredClone",x=>{const m=new Map(),s=x=>{if(x===null||typeof x!=="object")return x;if(m.has(x))return m.get(x);let y;
if(Array.isArray(x)){y=[];m.set(x,y);x.forEach((v,i)=>{y[i]=s(v)});return y}
if(x instanceof Map){y=new Map();m.set(x,y);x.forEach((v,k)=>y.set(s(k),s(v)));return y}
if(x instanceof Set){y=new Set();m.set(x,y);x.forEach(v=>y.add(s(v)));return y}
const t=Object.getPrototypeOf(x);if(t!==null&&t!==Object.prototype)return x;y={};m.set(x,y);for(const k of Object.keys(x))y[k]=s(x[k]);return y};return s(x)});
if(g.Element)p(Element.prototype,"replaceChildren",function(...a){while(this.firstChild)this.firstChild.remove();this.append(...a)});
if(g.AbortSignal)p(AbortSignal,"any",d=>{const c=new AbortController();for(const s of d){if(s.aborted){c.abort();break}s.addEventListener("abort",()=>c.abort(),{once:true})}return c.signal});
})();'''


def unduh(url):
    return urllib.request.urlopen(url).read()


def utama():
    if platform.system() != 'Windows':
        sys.exit('Alamat esbuild di alat/lawas.py baru untuk Windows x64.')
    paket = unduh(ESBUILD)
    if hashlib.sha256(paket).hexdigest() != SIDIK:
        sys.exit('Sidik esbuild tidak cocok. Dibatalkan.')
    cdn = (AKAR / 'js/lib/cdn.js').read_text('utf-8')
    sumber = {}
    for nama, akhiran in re.findall(r"^  (supabase|jspdf): \[J \+ '([^']+)'", cdn, re.M):
        isi = unduh('https://cdn.jsdelivr.net/npm/' + akhiran)
        sri = 'sha384-' + base64.b64encode(hashlib.sha384(isi).digest()).decode()
        if sri not in cdn:
            sys.exit(f'Sidik {nama} tidak sama dengan js/lib/cdn.js. Dibatalkan.')
        sumber[nama + '.js'] = isi
    for p in (AKAR / 'assets').glob('pdfjs-*/*.mjs'):
        sumber[p.name] = p.read_bytes()
    HASIL.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        exe = Path(t) / 'esbuild.exe'
        exe.write_bytes(tarfile.open(fileobj=io.BytesIO(paket)).extractfile('package/esbuild.exe').read())
        for nama, isi in sumber.items():
            r = subprocess.run([exe, '--loader=js', '--minify', '--charset=utf8', '--target=chrome80,safari13.1', '--log-level=error'], input=isi, capture_output=True)
            if r.returncode:
                sys.exit(f'{nama}: ' + r.stderr.decode())
            (HASIL / nama).write_bytes(TAMBALAN.encode() + b'\n' + r.stdout)
            print(f'assets/lawas/{nama}: {len(r.stdout) // 1024} KB')


utama()
