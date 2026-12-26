# Aturan proyek

## Naikkan versi sebelum setiap commit & push (WAJIB)

Setiap kali ada perubahan pada CSS, JS, `sw.js`, `index.html`, atau `peta/`, jalankan ini tepat sebelum commit, tanpa menunggu diminta:

```
python alat/versi.py
python alat/versi.py --cek
```

- Skrip menaikkan `<meta name="versi">` di `index.html` dan memasang `?v=` yang sama pada CSS/JS lokal dan semua import antarmodul di `js/`. Commit semua berkas yang ikut berubah. Jangan mengubah nomornya dengan tangan.
- Import baru cukup ditulis biasa (`from './x.js'`); skrip yang menambahkan `?v=`. Dua nomor berbeda membuat modul yang sama dimuat dua kali dan datanya terpisah.
- `css/tailwind.css` dibuat otomatis oleh skrip yang sama dari kelas yang tertulis di `index.html` dan `js/` (`alat/css.py`, setelan di `alat/tailwind.config.js`). Jangan menyuntingnya dengan tangan dan jangan kembali ke CDN Tailwind. Nama kelas harus tertulis utuh di kode, bukan disusun dari potongan.
- `index.html` memasang Content-Security-Policy: tidak boleh ada skrip sisipan atau `onclick=`. Pustaka luar baru harus memakai SRI di `js/lib/cdn.js` dan alamat lengkapnya ditambahkan ke `script-src`.
- Untuk mengembalikan kode lama, tetap naikkan versinya. Browser hanya menerima versi yang lebih besar.
- `js/versi.js` memuat ulang halaman saat ada versi baru. Jangan pernah membuatnya menghapus `localStorage` atau sesi masuk. Halaman yang menyimpan isian hanya di memori harus menyediakan `belumSimpan()`.
- `sw.js` (Service Worker) wajib tetap Network-First dan hanya menyimpan berkas portal sendiri, tidak pernah jawaban Supabase. Nama cache-nya ikut dinaikkan oleh skrip yang sama. Memuat ulang halaman tetap tugas `js/versi.js`; jangan menambah pemuatan ulang lewat `controllerchange`.

## Tabel atau kolom baru wajib ikut backup dan audit (WAJIB)

Setiap fitur yang menambah atau mengubah tabel database harus memperbarui keempatnya sekaligus, selain berkas migrasinya:

- `supabase/schema.sql`: bangun dari nol harus cukup dengan satu berkas ini.
- `ekspor_backup_penuh()` (di `schema.sql` dan migrasi baru): tambahkan tabel di `daftar_tabel` dan `tabel`, disebut satu per satu tanpa SQL dinamis. Kolom baru ikut otomatis. Sequence baru ditambahkan di `sequence`. Data rahasia ditaruh di skema `privat` dan tidak pernah diekspor.
- `alat/pulihkan-dari-json.py`: tambahkan di `TABEL`, `HAPUS`, dan `ISI` sesuai urutan foreign key, serta `setval` untuk sequence baru.
- `supabase/audit-produksi-hanya-baca.sql`: tambahkan di `tabel_resmi` dan `rpc_resmi`. Hasil audit harus tetap 0 BAHAYA dan 0 PERIKSA.

Padanannya di `js/data/demo.js` ikut diperbarui supaya Mode Uji Coba mengekspor isi yang sama. `supabase/` tidak ikut Git, jadi jangan pernah memakai `git add -f` di sana.
