# Cek Kedaluwarsa Barang

Website untuk memantau tanggal kedaluwarsa barang **per batch** di gudang.
Bisa dibuka di laptop dan HP, bisa scan barcode, dan bisa dipakai bersama satu tim.

## Dua mode

| Mode | Kapan | Data disimpan di |
|---|---|---|
| **Lokal** | `js/config.js` masih kosong | Browser perangkat itu saja |
| **Online** | `js/config.js` sudah diisi | Database Supabase, harus login |

Kalau baru mencoba, pakai mode lokal saja. Tidak perlu daftar apa pun.

---

## Bagian A — Coba di laptop (5 menit)

1. Buka folder ini di VS Code.
2. Klik kanan `index.html` › **Open with Live Server**.
3. Buka `http://127.0.0.1:5500` di Chrome atau Edge.

Atau lewat terminal: `python -m http.server 8000`, lalu buka `http://localhost:8000`.

> Jangan klik dua kali `index.html` (alamat `file:///`). Situsnya terbuka, tetapi kamera diblokir browser.

## Bagian B — Pasang di internet supaya bisa dibuka di HP

1. Buat repository **Public** di GitHub, misalnya `cek-kedaluwarsa`.
2. **Add file › Upload files**. Unggah **isi** folder ini (yang langsung berisi `index.html`), termasuk folder `js/vendor`.
3. **Settings › Pages** › *Deploy from a branch* › `main` › `/ (root)` › **Save**.
4. Tunggu 1–2 menit. Buka `https://NAMAKAMU.github.io/cek-kedaluwarsa/` di HP.
5. Di Chrome HP: menu ⋮ › **Tambahkan ke layar utama**.

## Bagian C — Sambungkan ke database (mode online)

1. **Daftar** di supabase.com › **New project** › region *Southeast Asia (Singapore)*.
2. **SQL Editor** › New query › tempel seluruh isi `supabase/schema.sql` › **Run**.
3. **Authentication › Users › Add user**: buat akun untuk setiap anggota tim (centang *Auto Confirm User*).
4. **Authentication › Sign In / Providers**: matikan **Allow new users to sign up**, supaya orang asing tidak bisa mendaftar sendiri.
5. **Project Settings › API** (atau **API Keys**): salin **Project URL** dan kunci **anon / publishable**.
6. Buka `js/config.js`, isi dua nilai itu, lalu simpan:
   ```js
   window.APP_CONFIG = {
     SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGciOi...',
   };
   ```
7. Unggah ulang `js/config.js` ke GitHub.
8. Buka situs, lalu login. Untuk memindahkan data lama: di situs lama pilih **Ekspor CSV**, lalu di situs baru pilih **Impor CSV**.

> 🔑 Kunci **anon** boleh ada di situs, karena tabelnya terkunci sampai pengguna login.
> Kunci **service_role / secret** jangan pernah ditaruh di situs atau dikirim ke siapa pun.

---

## Fitur

- Status otomatis: **Aman** (> 90 hari), **Peringatan** (31–90), **Kritis** (0–30, termasuk kedaluwarsa hari ini), **Kedaluwarsa** (sudah lewat). Ambang bisa diubah di *Pengaturan*.
- Kartu ringkasan yang bisa diklik sebagai filter, pencarian, filter area, dan urutan.
- Tambah, ubah, hapus batch. Hapus perlu dua klik. Barang + nomor batch yang sama tidak boleh ganda.
- Scan barcode: scanner USB/Bluetooth (ketik lalu Enter) dan **kamera HP**.
- Pemeriksaan fisik: hasil *Sesuai / Selisih jumlah / Selisih tanggal* dicatat, **stok di sistem tidak diubah**.
- Impor CSV dengan pratinjau: hanya baris yang benar yang masuk, baris yang salah dilaporkan. Ekspor CSV.
- Animasi loading: *Comet* saat memuat data, *Bounce* (3 titik) di tombol saat menyimpan, *Echo* saat kamera mencari barcode.
- Tampilan HP (tabel jadi kartu) dan mode gelap otomatis.

## Isi folder

| File | Gunanya |
|---|---|
| `index.html` | Kerangka halaman |
| `css/style.css` | Warna, tata letak, animasi |
| `js/config.js` | **Satu-satunya file yang kamu isi** (alamat dan kunci Supabase) |
| `js/logic.js` | Aturan bisnis: hitung status, tanggal, batch ganda, CSV |
| `js/store.js` | Tempat simpan data: lokal atau Supabase |
| `js/scanner.js` | Scan lewat kamera |
| `js/app.js` | Tampilan dan tombol-tombol |
| `js/vendor/` | Pustaka Supabase dan ZXing (pembaca barcode). **Wajib ikut diunggah.** |
| `supabase/schema.sql` | Kode pembuat tabel database |
| `tests/logic.test.js` | Tes otomatis aturan bisnis |

## Tes otomatis

Butuh Node.js 18+. Jalankan `npm test` di folder ini.

## Masalah yang sering muncul

| Pesan / gejala | Penyebab | Solusi |
|---|---|---|
| "Kamera hanya bisa dipakai lewat https://" | Dibuka lewat `file:///` atau IP laptop | Pakai Live Server di laptop, atau GitHub Pages di HP |
| "Pemindai gagal dimuat" | `js/vendor/zxing.min.js` tidak ikut | Unggah ulang folder `js/vendor` |
| "Izin kamera ditolak" | Izin kamera pernah ditolak | Ketuk ikon gembok di alamat situs › izinkan Kamera |
| GitHub Pages 404 | `index.html` ada di dalam subfolder | Unggah isi folder, bukan foldernya |
| "Email atau kata sandi salah" | Akun belum dibuat atau salah ketik | Cek di Supabase › Authentication › Users |
| Login jalan tapi data kosong / error | `schema.sql` belum dijalankan | Jalankan Bagian C langkah 2 |

## Lisensi pustaka

ZXing (Apache 2.0) dan supabase-js (MIT). Lihat `js/vendor/*-LICENSE.txt`.
