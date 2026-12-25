# Aturan proyek

## Naikkan versi sebelum setiap commit & push (WAJIB)

Setiap kali ada perubahan pada CSS, JS, atau `index.html`, jalankan ini tepat sebelum commit, tanpa menunggu diminta:

```
python alat/versi.py
python alat/versi.py --cek
```

- Skrip menaikkan `<meta name="versi">` di `index.html` dan memasang `?v=` yang sama pada CSS/JS lokal dan semua import antarmodul di `js/`. Commit semua berkas yang ikut berubah. Jangan mengubah nomornya dengan tangan.
- Import baru cukup ditulis biasa (`from './x.js'`); skrip yang menambahkan `?v=`. Dua nomor berbeda membuat modul yang sama dimuat dua kali dan datanya terpisah.
- Untuk mengembalikan kode lama, tetap naikkan versinya. Browser hanya menerima versi yang lebih besar.
- `js/versi.js` memuat ulang halaman saat ada versi baru. Jangan pernah membuatnya menghapus `localStorage` atau sesi masuk. Halaman yang menyimpan isian hanya di memori harus menyediakan `belumSimpan()`.
- Portal ini tidak memakai Service Worker. Bila suatu saat ditambahkan: Network-First untuk HTML/CSS/JS, dan nama cache-nya ikut dinaikkan oleh skrip yang sama.
