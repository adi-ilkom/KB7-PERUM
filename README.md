# Portal Warga — Perumahan Kutabumi 7 Astina Blok C

Portal transparansi kas, IPL, dan ronda untuk Blok C, RT 002/RW 016. Situs statis (tanpa proses build) di GitHub Pages dengan database Supabase.

Dibuat oleh Adi Putra

## 1. Coba di komputer (Mode Preview)

Aplikasi memakai ES Modules, jadi harus dibuka lewat server lokal, bukan klik dua kali `index.html`.

```
cd C:\Users\adi\Videos\kb7
python -m http.server 8080
```

Buka <http://localhost:8080>. `js/config.js` di repositori ini sudah terhubung ke Supabase, jadi yang terbuka adalah data asli. Untuk Mode Preview, kosongkan sementara `SUPABASE_URL` dan jangan di-commit. Dalam mode itu, data contoh disimpan di browser dan tanggal disimulasikan ke 12 Maret 2027.

| Masuk sebagai | Akses contoh |
|---|---|
| Warga | PIN `123456` |
| Admin | `admin` / `admin123` |
| Bendahara | `bendahara` / `bendahara123` |
| RT | `rt` / `rt123` |

Akun contoh ini tidak ada di mode online.

## 2. Siapkan Supabase

1. Buat proyek di <https://supabase.com>. Pilih region Singapore.
2. Buka **SQL Editor**, tempel seluruh isi `supabase/schema.sql`, klik **Run**. File ini aman dijalankan ulang.
3. Di SQL Editor yang sama, buat Admin pertama. Ganti password-nya:

   ```sql
   select public.setup_akun_staff('admin', 'PASSWORD-KUAT-ANDA', 'Nama Anda', 'master_admin');
   ```

4. Buka **Authentication > Sign In / Providers**, matikan **Allow new users to sign up**. Login email tetap aktif.
5. Ambil **Project URL** dan kunci **anon / publishable** dari pengaturan API proyek, lalu isi `js/config.js`:

   ```js
   export const SUPABASE_URL = 'https://xxxx.supabase.co';
   export const SUPABASE_ANON_KEY = 'kunci anon atau publishable';
   ```

   Alamat yang sama juga ada di `index.html` dan `.github/workflows/keep-alive.yml`; lihat langkah 6 di bagian 6.

   Kunci ini memang aman terlihat publik. **Jangan pernah** memakai kunci `service_role` / `secret`.
6. Masuk sebagai `admin`, lalu di **Pengaturan**: ganti PIN Warga, buat akun pengurus, isi nama pejabat dan rekening. Saldo awal diisi lewat form **Saldo Bersih 31 Desember 2026** di Beranda atau Keuangan. Warga belum bisa masuk selama PIN masih bawaan.
7. Di **Data Warga**, klik **Download Template Excel**. Nama 67 anggota ronda sudah terisi di dalamnya; lengkapi kolom **Blok** (mis. `C1`) dan **Nomor Rumah** (mis. `11`) bila sudah diketahui (boleh kosong dulu), lalu **Impor**. Alamat tampil seragam sebagai `Blok C1 No. 11`. Anggota ronda yang namanya sama tertaut otomatis; group ronda hanya diatur di **Menu Ronda**.

Akun utama `bendahara` dan `rt` dibuat lewat SQL Editor dengan perintah yang sama, peran `'bendahara'` atau `'rt'`.

Lupa password Admin? Jalankan ulang perintah langkah 3 dengan password baru.

Bila pembuatan akun lewat SQL ditolak di kemudian hari (Supabase mengubah skema `auth`): buat user di **Authentication > Users > Add user** dengan email `namauser@kb7.adiputra.org` dan centang auto-confirm, lalu daftarkan perannya:

```sql
insert into public.profiles (id, username, nama, peran)
select id, 'bendahara', 'Nama', 'bendahara' from auth.users where email = 'bendahara@kb7.adiputra.org';
```

## 3. Privasi nama warga

Repositori ini publik, jadi nama asli warga tidak boleh ikut diunggah. File berikut hanya ada di komputer pengurus dan diabaikan `.gitignore`:

- `supabase/schema.sql` — skema database beserta data awal anggota ronda. Jalankan langsung di SQL Editor Supabase dan simpan cadangannya di tempat pribadi.
- `js/demo/seed.asli.js` — salinan data contoh versi asli, tidak dipakai aplikasi.
- `assets/sumber/` — logo resolusi penuh.

`js/demo/seed.js` yang ada di repositori hanya berisi nama fiktif untuk Mode Preview. Jangan memakai `git add -f` untuk file di atas, dan jangan menyimpan backup Excel atau JSON di folder ini.

## 4. Deploy ke GitHub Pages

1. Buat repositori publik di GitHub, lalu unggah:

   ```
   git init -b main
   git add .
   git commit -m "Portal Warga Blok C"
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```

2. **Settings > Pages**: Source **Deploy from a branch**, Branch **main**, folder **/ (root)**.
3. Di pengelola DNS `adiputra.org`, tambahkan:

   | Type | Name | Target |
   |---|---|---|
   | CNAME | `blokc` | `USERNAME.github.io` |

4. Di **Settings > Pages**, pastikan Custom domain berisi `blokc.adiputra.org`, tunggu pemeriksaan DNS, lalu centang **Enforce HTTPS**.

## 5. Penjaga Supabase tetap aktif

`.github/workflows/keep-alive.yml` mengirim satu kueri ringan ke database tiap 4 hari. Uji manual: tab **Actions > Keep Supabase alive > Run workflow**. Bila gagal, GitHub mengirim email; buka dashboard Supabase dan aktifkan lagi proyeknya bila dijeda.

## 6. Pindah proyek atau pemulihan bencana

Dipakai bila akun GitHub atau proyek Supabase hilang, atau saat pindah ke proyek baru.

**Siapkan dari sekarang.** Simpan di tempat pribadi (mis. Google Drive), di luar folder ini:

- **Salinan seluruh folder proyek**, terutama `supabase/`. Folder itu sengaja diabaikan `.gitignore` karena memuat nama warga, jadi **tidak ada di GitHub** dan tidak bisa diunduh dari sana.
- **Backup Penuh (JSON)** dari **Pengaturan > Backup Data** (khusus Admin), minimal sebulan sekali. Isinya 20 tabel data beserta ID, nomor kuitansi terakhir, dan daftar akun pengurus (username, nama, tipe, izin), tanpa PIN dan password. Backup Excel hanya untuk dibaca, tidak bisa dipulihkan.

**Urutan pemulihan:**

1. Buat proyek Supabase baru, buka **SQL Editor**, lalu jalankan seluruh isi `supabase/schema.sql`. Cukup satu file ini; file `migrasi-*.sql` tidak perlu.
2. Buka **Authentication > Sign In / Providers**: matikan **Allow new users to sign up**, biarkan login email tetap aktif.
3. Buat akun Admin (ganti password-nya). Akun lain menyusul di langkah 5:

   ```sql
   select public.setup_akun_staff('admin', 'PASSWORD-KUAT-ANDA', 'Nama Anda', 'master_admin');
   ```

4. Di komputer, ubah backup menjadi SQL (cukup Python, tanpa pustaka tambahan):

   ```
   python alat/pulihkan-dari-json.py "D:\Cadangan\backup-penuh-blokc-2027-03-12.json"
   ```

5. Jalankan `supabase/hasil-restore.sql` di SQL Editor. Bila backupnya besar, hasilnya beberapa file bernomor: jalankan berurutan. SQL Editor akan memperingatkan adanya perintah hapus; itu untuk membuang data bawaan `schema.sql`. Semua baris hasil harus **OK**. Lalu buat akun pengurus lain dari daftar perintah di bagian paling bawah file itu.
6. Ganti URL dan kunci Supabase di **tiga file**:

   | File | Yang diganti |
   |---|---|
   | `js/config.js` | `SUPABASE_URL` dan `SUPABASE_ANON_KEY` |
   | `index.html` | alamat Supabase di `connect-src` (baris Content-Security-Policy). Bila terlewat, browser memblokir database |
   | `.github/workflows/keep-alive.yml` | `SUPABASE_URL` dan `SUPABASE_KEY` |

   Lalu jalankan `python alat/versi.py` dan `python alat/versi.py --cek`.
7. Unggah ke GitHub dan atur Pages serta DNS seperti bagian 4. Bila nama akun GitHub berubah, ganti target CNAME `blokc`. Jalankan workflow keep-alive sekali dari tab **Actions**.
8. Masuk sebagai Admin, lalu **Pengaturan > PIN Warga > Ganti PIN**. PIN lama tidak ikut dicadangkan.
9. Jalankan `supabase/audit-produksi-hanya-baca.sql`. Hasilnya harus tanpa BAHAYA dan PERIKSA. Baris **Cakupan Backup Penuh (JSON)** menjadi PERIKSA bila ada tabel yang belum ikut backup.
10. Hapus `supabase/hasil-restore*.sql`, karena isinya data pribadi warga.

SQL hasil restore menolak berjalan di database yang sudah punya catatan lain, supaya data yang sedang dipakai tidak tertimpa. Portal sengaja tidak punya tombol pemulihan.

## Aturan yang perlu diketahui pengurus

- **Tutup buku** mengunci berdasarkan tanggal uang dicatat. Tunggakan Januari tetap bisa dibayar di Maret dan masuk ke buku Maret. Penutupan harus berurutan dari bulan paling awal, dan pembukaan kembali dari bulan terakhir, supaya saldo yang sudah ditutup tidak bergeser.
- **Tanggal ke depan** dibatasi 12 bulan untuk transaksi, IPL, tagihan rutin, dan konfirmasi setoran. Tanggal paling awal 1 Januari 2027, karena uang sebelumnya sudah termasuk Saldo Bersih. Kas Ronda dikecualikan: berjalan sejak 27 Desember 2026.
- **Kiriman ulang aman**: tiap formulir baru membawa `client_request_id`. Bila sinyal putus dan tombol simpan ditekan lagi, server mengenali kiriman yang sama dan tidak mencatatnya dua kali.
- **Satu saldo Kas Blok C.** Semua uang masuk menambah dan semua uang keluar mengurangi satu angka. **Kas Ronda** berdiri sendiri dan tidak pernah dijumlahkan ke Kas Blok C, baik di layar, PDF, maupun Excel. Perlu `supabase/migrasi-kas-tunggal.sql`.
- **Tagihan rutin** (Keamanan, Sampah, Rukem) baru mengurangi saldo setelah Bendahara mencatat pembayarannya. Nominalnya bebas sesuai uang yang dibayarkan; angka contekan hanya bantuan.
- **Salah input** dibatalkan lewat "Batalkan (Salah Input)". Saldo kembali, catatannya tetap terlihat dengan tulisan dicoret. Tidak ada tombol ubah atau hapus, dan cap waktu "Dicatat" selalu dari server.
- **Saldo Bersih 31 Desember 2026** menjadi saldo awal Januari 2027 dan tidak tampil sebagai uang masuk Desember. Pembukuan penuh, termasuk IPL dan tagihan rutin, mulai 1 Januari 2027. Isinya saldo Kas Blok C, saldo Kas Ronda, dan centang warga yang sudah bayar IPL di muka. Centang itu bernilai Rp0 supaya uangnya tidak terhitung dua kali. Bisa disimpan ulang sampai ada buku yang ditutup. Perlu `supabase/migrasi-mulai-januari.sql`.
- **Pembagian kompensasi ronda** dihitung server per malam, hanya dari warga berstatus Kompensasi (artinya sudah bayar): 1 orang seluruhnya untuk kopi/konsumsi regu, 2 orang atau lebih 50% kopi dan 50% Kas Ronda. Hanya bagian Kas Ronda yang dititipkan di Ketua Ronda dan dikonfirmasi. Malam yang setorannya sudah ada sebelum aturan ini tetap 100% Kas Ronda (`ronda_malam.bagi_kompensasi`). Perlu `supabase/migrasi-kompensasi-ronda.sql`.
- **Kompensasi Susulan**: yang tercatat Alfa, Izin Kerja, atau Sakit bisa membayar di hari lain lewat Ronda > Absensi, Ronda > Kompensasi, atau Keuangan > Kas Ronda. Uangnya 100% masuk Kas Ronda, status asalnya disimpan, dan jatah kopi malam itu tidak berubah. Membatalkannya mengembalikan saldo dan status asal. Setelah hari ronda lewat, status itu tidak bisa diubah menjadi Kompensasi lewat absensi biasa.
- **Saldo Bersih untuk Kas Ronda** diisi sebagai saldo per 31 Desember 2026. Server hanya menyimpan selisihnya dengan catatan yang sudah ada, jadi uangnya tidak terhitung dua kali.
- **Foto nota** dikecilkan di HP menjadi JPEG sekitar 150–250 KB (paling besar 250 KB) lalu disimpan di bucket privat `nota-kas`. Warga yang sudah masuk bisa melihatnya. Fotonya tidak ikut Backup JSON; yang ikut hanya nama berkasnya.
- **Bersihkan Foto Nota** (Pengaturan, khusus Admin) menghapus file foto nota dari tahun yang sudah lewat, permanen. Tahun berjalan dikunci menurut tanggal server. Tahunnya mengikuti tanggal transaksi. Angka transaksi tidak berubah, tidak dicatat di Riwayat Perubahan, dan setiap transaksinya diberi keterangan. Perlu `supabase/migrasi-bersih-nota.sql`.
- **Hak akses** dijaga di database, bukan hanya di tampilan:

  | Akun | Bisa mengubah |
  |---|---|
  | Master Admin (satu akun) | Semuanya. Hanya akun ini yang bisa mengacak jadwal ronda, membuka buku, mengubah kop surat dan pengaturan, serta mengelola akun dan PIN |
  | `bendahara` | Bawaan: Keuangan & IPL dan Kas Ronda & Kompensasi. Ditambah tutup buku |
  | `rt` | Bawaan: Data Warga, Absensi Ronda, dan Kas Ronda & Kompensasi. Ditambah anggota regu, status Wajib/Bebas Ronda, bulan mulai wajib IPL, rincian tarif IPL, hapus data warga (bisa dimatikan Master Admin lewat sakelar di Pengaturan > Akun Pengurus), serta pola hari dan jam di Pengaturan Ronda |
  | Akun tambahan (jabatan bebas) | Hanya izin yang dicentang: Data Warga, Keuangan & IPL, Kas Ronda & Kompensasi, Absensi Ronda, Pengumuman & Dokumentasi. Kas Ronda & Kompensasi tidak membuka Kas Blok C maupun IPL |
  | Warga (PIN) | Hanya absensi ronda, pada hari ronda pukul 00.00 sampai batas absensi (bawaan 09.00 WIB) dengan menulis nama pencatat. Selebihnya melihat dan mengunduh PDF |

- **Akun pengurus** dibuat di **Pengaturan > Akun Pengurus**. Klik sebuah akun untuk memeriksa wewenangnya atau mengubah izinnya. Jabatan hanya nama: akun tambahan berjabatan "RT" tetap tidak bisa mengubah tarif IPL.
- **Struktur Pengurus** (Menu) terlihat oleh semua yang sudah masuk; hanya Admin yang bisa mengubah dan mengurutkannya. Datanya terpisah dari penanda tangan PDF di Pengaturan. Perlu `supabase/migrasi-struktur-pengurus.sql`.
- **Catatan Pengurus** (Menu) hanya muncul untuk akun pengurus. Semua pengurus bisa membaca dan menambah; mengubah isi dan status hanya pembuatnya atau Admin; menghapus hanya Admin. Tidak memengaruhi angka apa pun dan sengaja tidak dicatat di Riwayat Perubahan, karena riwayat bisa dibaca warga. Perlu `supabase/migrasi-catatan-pengurus.sql`.
- **Dokumentasi** (Menu) berisi video YouTube (hanya gambar sampul, dibuka di YouTube) dan satu tautan foto, bawaannya channel Telegram. Yang bisa mengubahnya sama dengan pengelola Kegiatan. Tidak ada berkas yang diunggah ke Supabase. Perlu `supabase/migrasi-dokumentasi.sql`.
- **Jadwal ronda** dibuat Admin lewat **Ronda > Buat / Acak Jadwal Baru**. Semua berjalan di draf sampai ditekan "Terapkan sebagai Jadwal Aktif". Peserta diambil dari Data Warga: rumah Aktif yang tidak ditandai Bebas Ronda. Malam ronda sebelum tanggal mulai tetap memakai susunan lama.
- **Poster Jadwal** selalu mengikuti jadwal aktif dan bisa diunduh sebagai PNG atau PDF oleh semua peran.
- **Pengaturan Ronda** (Pengaturan): Admin mengaktifkan atau menonaktifkan ronda; Admin dan `rt` mengatur pola hari (Mingguan, Harian, Custom), jam selesai, dan batas absensi. Bawaannya malam Minggu pukul 00.00–04.00 WIB, batas 09.00. Mengganti pola memulai putaran baru pada tanggal yang dipilih; jadwal sebelumnya tetap. Selama nonaktif, data lama menjadi arsip baca saja. Perlu `supabase/migrasi-pengaturan-ronda.sql`.
- **Absensi ronda** boleh diisi siapa pun yang sudah masuk portal, hanya pada tanggal jadwal itu pukul 00.00 sampai batas absensi (bawaan 09.00 WIB) menurut jam server. Warga hanya mengisi yang masih kosong; setelah tersimpan, perubahan hanya oleh pengurus. Di luar jam itu hanya Admin, RT, atau akun berizin Absensi Ronda yang bisa mengisi dan mengoreksi. Tarif kompensasi hanya diubah Admin di Pengaturan, dan nominalnya disalin ke tiap absensi sehingga laporan lama tidak berubah; "Titip di Ketua Ronda" berarti bagian Kas Ronda masih dipegang Ketua Ronda.
- **Mode Uji Coba** (Pengaturan atau Menu, khusus Admin) menyalin data ke memori browser dan mengunci koneksi Supabase. Admin bisa mencoba semua fitur, termasuk sebagai warga pada jam simulasi. Percobaan disimpan di `sessionStorage` tab itu saja: tetap ada saat halaman dimuat ulang, terhapus saat tab ditutup atau **Keluar & Reset Uji Coba** ditekan. Setelah keluar, Admin langsung kembali ke portal asli tanpa masuk ulang.
- **Data dimuat per tahun.** Halaman hanya menarik tahun berjalan (`get_portal_ringkas`); tahun lain baru diminta saat dipilih (`get_data_tahun`). Riwayat Perubahan dimuat per 100 catatan. Hanya Backup Excel dan Mode Uji Coba yang menarik semua tahun.
- **Jam portal mengikuti server (WIB)**, bukan jam HP: dari `waktu` di setiap muatan data, dan dari kepala `Date` situs di halaman masuk atau saat jam HP berubah. Tahun yang tidak tersedia jatuh ke tahun terdekat (`tahunAda` di `js/lib/app.js`).
- **Saldo Awal Tahun** dihitung server dari seluruh catatan sebelum 1 Januari ditambah Saldo Bersih (sekali saja). Angkanya tidak disimpan, jadi koreksi di tahun lama langsung mengubah saldo tahun-tahun sesudahnya. Aturan yang sama ada di `privat.ringkasan_kas` (database) dan `js/lib/tahun.js` (mesin lokal); ubah keduanya bersamaan.
- **Kapasitas Server** (Pengaturan, khusus Admin) menampilkan pemakaian Database dan Storage Supabase. Perlu `supabase/migrasi-monitor-kapasitas-db.sql`.
- **Periode jadwal ronda**: satu jadwal yang diterapkan berlaku satu putaran (8 regu = 8 malam ronda), sama dengan periode di poster. Setelah itu portal menampilkan "Jadwal Belum Tersedia" sampai Admin menerapkan jadwal berikutnya. Penjagaan di server: `supabase/migrasi-periode-ronda.sql`.
- **Pasang Aplikasi**: portal bisa dipasang di layar utama HP. Tombolnya ada di halaman masuk dan menu, lalu hilang sendiri setelah terpasang. Aturan dan panduan per HP ada di `js/lib/pwa.js`; ikonnya `assets/ikon-*.png`.
- **QRIS dinamis** dibuat dari QRIS statis. Coba bayar nominal kecil lebih dulu, karena penerimaannya bergantung pada penerbit QRIS dan aplikasi bank.
- **Ganti PIN** langsung mengeluarkan semua warga yang sedang masuk.
- Unduh **Backup Penuh (JSON)** dan **Backup Excel** tiap bulan dan simpan di tempat pribadi. Yang bisa dipulihkan hanya JSON (bagian 6). Perlu `supabase/migrasi-backup-penuh.sql`.

## Keamanan

- Peran publik (`anon`) tidak punya akses ke tabel mana pun. Warga membaca lewat fungsi baca (`get_portal_ringkas`, `get_data_tahun`) memakai token dari `verify_warga_pin`, yang membatasi percobaan PIN salah per jaringan. Serangan dari banyak jaringan memperketat batas itu dan mencatat peringatan di Riwayat Perubahan, tanpa mengunci warga lain.
- `index.html` memasang Content-Security-Policy. Menambah pustaka, gambar, atau alamat Supabase baru harus disertai perubahan di sana.
- Catatan modul Keamanan (akun, izin, PIN) di Riwayat Perubahan hanya dikirim ke pengurus.
- No. HP di Data Warga tidak pernah dikirim ke sesi warga, bukan sekadar disembunyikan di layar. Yang terlihat warga hanya nomor yang sengaja diisi Admin di Struktur Pengurus.
- Semua perubahan lewat fungsi database yang memeriksa peran, kunci buku, dan menulis `audit_logs`. Aplikasi tidak bisa mengubah atau menghapus log. Pemilik proyek Supabase secara teknis tetap punya kendali penuh atas database.

## Struktur

```
index.html  CNAME  manifest.webmanifest
assets/     logo, favicon (sumber/ = logo asli resolusi penuh)
css/app.css
sw.js                 Service Worker (Network-First, cadangan luring)
js/config.js          URL & kunci publik Supabase
js/main.js            kerangka, navigasi, hak akses menu
js/versi.js           pembaruan otomatis di browser warga
js/data/              store, online (Supabase), demo (localStorage)
js/demo/seed.js       data contoh fiktif
js/lib/               logic (aturan bisnis), tahun (saringan per tahun), pdf, excel, qris, ui, util, cdn
js/views/             satu file per halaman
alat/pulihkan-dari-json.py  mengubah Backup Penuh (JSON) menjadi SQL pemulihan
alat/versi.py         menaikkan nomor versi (wajib sebelum commit, lihat CLAUDE.md)
supabase/schema.sql   tabel, RLS, RPC, data awal (hanya lokal, tidak di repositori)
```
