# VO Premium Web

Dashboard pribadi untuk menghubungkan beberapa akun WhatsApp (multi-sesi) melalui pairing code. Setiap akun yang terhubung memiliki pengaturan terpisah. Ini adalah **aplikasi mandiri**, bukan plugin untuk Dionysus.

> Ini dashboard **satu pemilik / satu password bersama**, bukan platform multi-user dengan akun terpisah. Siapa pun yang mengetahui password dapat melihat nomor dan kode pairing, mengubah pengaturan, serta menghapus semua sesi. Jangan jadikan layanan publik untuk banyak orang tanpa menambahkan sistem akun, isolasi pengguna, dan pengamanan produksi.

## Fitur

- Tambah beberapa nomor WhatsApp lewat web; kode pairing tampil pada kartu masing-masing.
- Balas foto/video/audio sekali lihat dengan `ambil` atau `.rvo`; bot mengirim media ke chat dengan nomor dirinya sendiri, bukan membalas media di chat asal.
- View-once otomatis, auto downloader, dan izin otomatis di grup bisa dinyalakan/dimatikan **per sesi** lewat web atau perintah. Awalnya view-once otomatis dan grup mati, auto downloader hidup.
- Tautan dari pesan masuk otomatis diproses dan hasil dikirim ke chat sendiri. Tombol unduh manual di kartu dan `.dl <link>` juga tersedia. Hanya satu unduhan per sesi pada satu waktu; tautan berikutnya ketika sibuk dilewati.
- Downloader memakai yt-dlp dan hanya menerima tautan HTTPS untuk domain TikTok, YouTube, Instagram, Facebook, X/Twitter, Vimeo, Dailymotion, Reddit, dan SoundCloud. Tidak menjamin semua link/formats/situs berhasil: posting privat, login, DRM, pembatasan region/situs, ukuran dan perubahan situs dapat menggagalkan download. Bukan downloader untuk semua URL di internet.
- Sesi dan pengaturan disimpan pada filesystem; Railway Volume diperlukan agar bertahan saat redeploy. Cache pesan, aktivitas, dan status proses di RAM.

## Deploy ke GitHub dan Railway

### 1. Push ke GitHub

Extract ZIP sehingga `Dockerfile`, `package.json`, `package-lock.json`, `src/` dan `public/` berada di **root repository**. Upload file-file itu ke repository GitHub baru (disarankan private). Jika pakai Git:

```bash
git init
git add .
git commit -m "Initial VO Premium Web"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

Ganti URL dengan repository milikmu. `.gitignore` mencegah `.env`, `data/`, `tmp/`, dan `node_modules/` ikut ter-upload. **Jangan pernah upload data sesi, password, secret, atau pairing code.**

### 2. Buat service Railway

1. Di Railway pilih **New Project → Deploy from GitHub repo**, lalu pilih repository-mu.
2. Railway akan menggunakan `Dockerfile` di root. Image memasang Node.js 22, Python 3 dan ffmpeg. Build membutuhkan akses npm registry, Debian package repository, dan PyPI. Dockerfile memasang yt-dlp versi tetap beserta dependensi dan Node.js untuk JavaScript runtime.
3. Di tab **Variables**, tambahkan:

| Nama | Isi |
| --- | --- |
| `DASHBOARD_PASSWORD` | Password kuat dan acak, minimal 24 karakter; dipakai untuk login web |
| `SESSION_SECRET` | String acak lain, minimal 32 karakter; jangan sama dengan password |
| `DATA_DIR` | `/data` |

Gunakan dua nilai acak berbeda. Contoh perintah untuk membuat masing-masing nilai di komputermu: `openssl rand -hex 32` (jalankan dua kali). Simpan dengan aman dan **jangan** letakkan nilai asli di GitHub. Dockerfile sudah mengatur `NODE_ENV=production` dan `DATA_DIR=/data`. Railway menyuntikkan `PORT`, jadi tidak perlu mengisinya secara manual.

4. Tambahkan **Volume** pada service dengan mount path **`/data`**. Pastikan variabel `DATA_DIR` sama dengan mount path. Volume menyimpan `auth/` dan `sessions.json`, sehingga perlu dijaga dan dibackup secara aman. Tanpa Volume sesi dan pengaturan dapat hilang saat deployment diganti. Bila sebelumnya terlanjur berjalan tanpa Volume, pairing kembali mungkin diperlukan setelah Volume dipasang.
5. Gunakan **satu replica / satu instance** saja. Aplikasi ini tidak dirancang untuk beberapa proses menulis sesi yang sama atau memegang akun WhatsApp secara bersamaan. Volume dapat menyebabkan jeda saat redeploy. Jika tersedia, atur healthcheck path ke `/health` di Settings.
6. Di **Settings → Networking → Generate Domain**, buat domain Railway, lalu buka URL HTTPS-nya. Bila variabel/Volume baru diubah, lakukan deploy ulang jika Railway memintanya.
7. Login memakai `DASHBOARD_PASSWORD`. Masukkan nomor WhatsApp yang akan dijadikan bot, misalnya `6281234567890`, lalu pilih **Dapatkan pairing code**. Tunggu kodenya tampil di kartu (bisa beberapa saat).
8. Pada WhatsApp di HP: **Perangkat tertaut → Tautkan perangkat → Tautkan dengan nomor telepon**. Masukkan kode yang muncul. Nama/letak menu bisa berubah sesuai versi WhatsApp. Jika berhasil, kartu menampilkan **TERHUBUNG**. Tambah nomor lain dengan cara yang sama.

Panduan UI dapat berubah; dokumentasi Railway: https://docs.railway.com/volumes dan https://railway.com/guides/docker-compose. Railway dapat mengenakan biaya untuk service, resource dan Volume sesuai paketmu; cek harga yang berlaku sebelum menjalankan.

### Variabel opsional

| Nama | Default | Keterangan |
| --- | --- | --- |
| `MAX_SESSIONS` | `5` | Maksimum 1–30 sesi per deployment. Sesuaikan resource; bukan jaminan bisa menjalankan 30 sesi. |
| `MAX_MEDIA_MB` | `50` | Batas media 1–100 MB; WhatsApp dapat menerapkan batas sendiri. |
| `DOWNLOAD_TIMEOUT` | `180` | Batas waktu unduhan detik, 20–900. |
| `YTDLP_PATH` | kosong | Gunakan executable yt-dlp lain, bila perlu. |
| `FFMPEG_LOCATION` | kosong | Path executable/folder ffmpeg opsional; image sudah memasangnya. |

## Perintah WhatsApp

Kirim perintah dari **akun WhatsApp yang dijadikan bot**. Gunakan chat dengan diri sendiri untuk mengubah pengaturan tanpa mengirim perintah ke orang lain.

| Perintah | Fungsi |
| --- | --- |
| Reply `ambil` atau `.rvo` | Ambil pesan sekali lihat yang di-reply dan kirim hasil ke diri sendiri. |
| `.rvoauto on` / `.rvoauto off` | Aktifkan/matikan penyimpanan otomatis. |
| `.autodl on` / `.autodl off` | Aktifkan/matikan downloader otomatis. |
| `.grup on` / `.grup off` | Izinkan/nonaktifkan fitur otomatis di grup. |
| `.dl https://...` | Mulai download manual untuk tautan yang didukung. |
| `.status` / `.menu` | Tampilkan status. |

Perintah tanpa prefix seperti `ambil` juga didukung. Saat kamu me-reply dengan `ambil`, **teks perintah tetap terlihat di chat asal**. Mode otomatis tidak membalas di chat asal, tetapi tidak ada jaminan pengirim tidak mengetahui aktivitasmu: tanda baca atau perilaku WhatsApp bisa berbeda. Gunakan fitur ini hanya dengan izin pemilik media dan hormati privasi.

Otomatis memproses **pesan masuk baru** saat sesi terhubung, bukan riwayat maupun tautan yang kamu kirim sendiri. Mode reply mengandalkan cache maksimum 500 pesan selama hingga 6 jam atau isi kutipan; cache hilang saat restart. Media bisa gagal jika sudah kedaluwarsa atau WhatsApp mengubah protokolnya. Sesi yang logout perlu dihapus dari dashboard lalu pairing ulang; hapus perangkat tertaut di aplikasi WhatsApp juga jika ingin mencabut akses sepenuhnya.

## Keamanan & keterbatasan

- Baileys adalah library tidak resmi, bukan produk resmi WhatsApp. Pairing, pemrosesan media dan status akun dapat berubah atau dibatasi WhatsApp. Tidak ada jaminan 100% selalu berfungsi atau akun bebas risiko.
- Sesi WhatsApp disimpan sebagai file sensitif pada Volume dan **tidak dienkripsi terpisah oleh aplikasi**. Siapa pun dengan akses ke Volume atau dashboard dapat memperoleh akses akun. Batasi akses Railway/GitHub, jangan bagikan pairing code, dan jangan publikasikan data. Hapus perangkat tertaut dari HP jika ada kecurigaan kompromi.
- Cookie login bersifat HTTP-only, SameSite strict, dan Secure saat production (butuh HTTPS). Mengganti `SESSION_SECRET` membuat cookie lama tidak berlaku. Logout hanya membersihkan cookie browser, bukan mencabut cookie yang sudah dicuri.
- Rate limit login bersifat sederhana, per-proses dan global; bukan proteksi keamanan tingkat enterprise. Domain allowlist downloader juga bukan sandbox jaringan penuh karena layanan dapat melakukan redirect. Gunakan deployment/container terisolasi dan batasi akses; jangan tawarkan dashboard ini ke publik.
- Download memakai file sementara di `tmp/` (filesystem container, bukan Volume). File normalnya dihapus setelah selesai/gagal; force-stop dapat meninggalkan file sementara sampai container diganti. Volume tetap hanya berisi data sesi/pengaturan.

## Jalankan lokal untuk pengembangan

Butuh Node.js 20+, npm, Python 3, dan sebaiknya ffmpeg. npm install lokal membutuhkan akses ke npm/GitHub (package lokal mengunduh executable yt-dlp saat pemasangan). Docker Railway berbeda: yt-dlp diinstal dari PyPI.

```bash
npm install
cp .env.example .env
# edit .env dan isi DASHBOARD_PASSWORD serta SESSION_SECRET yang kuat dan berbeda
npm start
```

Buka `http://localhost:3000`. Jangan atur `NODE_ENV=production` untuk HTTP lokal karena cookie Secure hanya terkirim lewat HTTPS. `.env` tidak boleh di-push. Jalankan `npm test` untuk tes logika, downloader tiruan dan endpoint login; tes ini **tidak** menggunakan akun WhatsApp atau tautan media nyata.

## Troubleshooting

- **Deploy gagal / healthcheck error:** cek logs, pastikan password ≥24 karakter dan secret berbeda ≥32 karakter, Dockerfile di root, Railway dapat mengakses npm/PyPI/Debian, dan Volume dapat ditulis.
- **Tidak bisa login:** pastikan membuka domain HTTPS, password yang dimasukkan sesuai Variables, dan deploy terbaru sudah aktif. Terlalu banyak percobaan login akan membatasi login sekitar 15 menit (atau sampai proses restart).
- **Kode tidak muncul / koneksi terputus:** periksa nomor dan jaringan outbound di logs Railway; tunggu koneksi ulang. Jika akun logout, hapus sesi dan pairing ulang. Jangan terus-menerus meminta kode pairing.
- **Tidak menyimpan setelah deploy:** pastikan Volume terpasang pada `/data` dan `DATA_DIR=/data`; cek jumlah replica hanya satu.
- **Unduhan gagal:** pastikan tautan HTTPS dari platform yang didukung dan konten publik; batas situs, autentikasi, ukuran, serta perubahan yt-dlp dapat memengaruhi hasil. Jika perlu perbarui versi yt-dlp pada Dockerfile, pastikan dependensinya kompatibel, lalu build/deploy ulang.

## Hasil pengecekan versi ini

- `npm ci --omit=dev` diuji pada instalasi bersih; tes unit/integrasi berjalan pada Node.js 20 dan 22.
- Dashboard login, tampilan desktop/mobile, kartu pairing simulasi dan toggle diuji menggunakan browser Chromium.
- Koneksi sandbox ke WhatsApp mencapai tahap event QR (tanpa memasukkan nomor atau menyelesaikan pairing). Unduhan video YouTube publik kecil berhasil memakai yt-dlp.
- Alur pairing memakai socket tiruan untuk tes otomatis; kirim media WhatsApp asli dan deployment Railway nyata tetap perlu diuji memakai akun serta project-mu. Tidak ada jaminan bebas error: jaringan, versi WhatsApp, situs penyedia dan perubahan Railway dapat memengaruhi hasil.
