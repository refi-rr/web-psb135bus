# Arsitektur 135 Trans

## Topologi runtime

```text
Browser
  ├─ /                    React landing page
  ├─ /cms                 React CMS
  └─ /api/*               Express API :5006
                               │ loopback only
                               ▼
                          PostgreSQL :5432
```

Semua komponen di atas dikemas dalam satu image dan satu container. Hanya port 5006 yang dipublikasikan. Volume Docker menyimpan direktori data PostgreSQL.

## Aliran konten

```text
CMS editor -> authenticated API -> validasi/CSRF -> PostgreSQL
                                                    │
Landing page <- public content API <----------------┘
Form pemesanan -> validation + rate limit -> inquiries -> CMS inbox
```

Konten teks utama tersimpan pada `site_content.content` (JSONB). Koleksi yang memerlukan CRUD/urutan/status aktif memakai tabel terpisah: `fleet`, `features`, `service_areas`, `faqs`, dan `testimonials`. Gambar hero, tentang, galeri, dan armada disimpan sebagai data URL base64 di PostgreSQL. Endpoint `/media/...` mendekode data tersebut menjadi respons gambar cacheable tanpa menambah storage terpisah.

## Invarian penting

- Semua mutasi CMS memerlukan session valid, origin yang sesuai, dan `X-CSRF-Token`.
- Cookie session tidak dapat dibaca JavaScript (`HttpOnly`) dan memakai `SameSite=Strict`.
- Gambar hanya menerima MIME yang diizinkan dan ukuran hasil decode maksimal 4 MB.
- PostgreSQL tidak pernah dipublikasikan ke host.
- Seed hanya mengisi koleksi kosong; konten hasil edit tidak ditimpa saat restart.
- Upgrade aset hanya mengganti SVG placeholder seed lama; gambar hasil edit pengguna dipertahankan.
- Akun admin mengikuti environment saat container start; mengganti password environment dan recreate container memperbarui hash akun tersebut.

## API ringkas

| Method | Path | Akses | Tujuan |
|---|---|---|---|
| GET | `/api/health` | Publik | Kesehatan web + database |
| GET | `/api/public/site` | Publik | Seluruh konten landing page |
| GET | `/media/content/:slot/:file` | Publik | Gambar konten dari base64 PostgreSQL |
| GET | `/media/fleet/:id/:file` | Publik | Gambar armada dari base64 PostgreSQL |
| GET | `/robots.txt`, `/sitemap.xml` | Publik | Discovery dan aturan crawler |
| POST | `/api/public/inquiries` | Publik + rate limit | Kirim permintaan sewa |
| POST | `/api/admin/login` | Publik + rate limit | Membuat session admin |
| GET | `/api/admin/dashboard` | Admin | Konten, koleksi, lead, statistik |
| PUT | `/api/admin/content` | Admin + CSRF | Perbarui konten utama |
| POST/PUT/DELETE | `/api/admin/:collection` | Admin + CSRF | CRUD koleksi CMS |
| PATCH | `/api/admin/inquiries/:id` | Admin + CSRF | Ubah status lead |

## Batas implementasi awal

- Form publik mencatat permintaan ke CMS; belum mengirim notifikasi WhatsApp/email otomatis.
- Estimasi harga pada armada adalah label konten, bukan mesin kalkulasi tarif.
- Ulasan awal sengaja diberi label contoh agar tidak dipresentasikan sebagai klaim pelanggan nyata.

## Motion dan aksesibilitas

- Opening sequence berjalan singkat setelah konten publik siap, lalu melepas scroll lock secara otomatis.
- `IntersectionObserver` mengaktifkan reveal satu kali ketika kelompok konten masuk viewport; tidak ada listener `scroll` JavaScript per elemen.
- Animasi utama hanya mengubah `transform` dan `opacity` agar tidak memicu layout berulang.
- CSS scroll-driven animation dipakai sebagai progressive enhancement untuk progress bar dan dekorasi parallax.
- `prefers-reduced-motion: reduce` menonaktifkan opening, parallax, floating loop, dan reveal non-esensial.
