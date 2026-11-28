# 135 Trans — Landing Page + CMS

Website sewa bus/elf dengan landing page publik dan CMS admin dalam satu aplikasi. Seluruh konten awal dibuat sebagai seed dan dapat diubah melalui CMS. Gambar disimpan di kolom PostgreSQL sebagai data URL base64—tidak ada storage upload terpisah.

## Menjalankan dengan Docker

Kebutuhan: Docker Engine + Docker Compose.

1. Salin `.env.example` menjadi `.env`.
2. Ganti seluruh password contoh dengan nilai kuat dan unik.
3. Jalankan:

```bash
docker compose up -d --build
```

4. Buka:

- Landing page: `http://localhost:5006`
- CMS: `http://localhost:5006/cms`
- Health: `http://localhost:5006/api/health`

Login CMS memakai `ADMIN_USERNAME` dan `ADMIN_PASSWORD` dari `.env`. Password admin disimpan sebagai hash bcrypt. Nilai dari `.env` tidak boleh dimasukkan ke source control.

## Operasional

Deployment sengaja hanya memiliki **satu service/container**, sesuai kebutuhan proyek. Container tersebut menjalankan dua proses yang dikelola satu entrypoint: PostgreSQL internal pada loopback dan Node/Express pada port 5006. Port PostgreSQL tidak diekspos. Data persisten berada di volume `lintas135_postgres`.

```bash
docker compose ps
docker compose logs -f lintas135
curl http://localhost:5006/api/health
```

Perubahan nilai environment memerlukan recreate container:

```bash
docker compose up -d --build --force-recreate
```

Backup database dari container:

```bash
docker compose exec -T lintas135 pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > lintas135-backup.sql
```

Catatan: untuk skala besar/HA, PostgreSQL sebaiknya dipisahkan menjadi managed database. Arsitektur gabungan ini dipilih khusus untuk memenuhi batas satu container.

## Fitur CMS

- Login admin dengan session cookie HttpOnly, SameSite Strict, CSRF token, origin check, dan rate limit.
- Editor identitas, kontak, hero, statistik, alur pemesanan, bagian tentang, CTA, dan SEO.
- CRUD armada, keunggulan, area layanan, FAQ, dan ulasan.
- Inbox permintaan sewa dengan status follow-up.
- Upload PNG/JPEG/WebP hingga 12 MB. Browser otomatis mengecilkan dimensi maksimal 1920 px dan mengonversinya ke WebP sebelum menyimpan hasil base64 (maksimal 4 MB) ke PostgreSQL.
- Editor alt text, metadata SEO, dan galeri foto fasilitas.
- Konten contoh ulasan ditandai jelas sebagai contoh sampai diganti dengan ulasan asli.
- Motion system ringan: opening sequence, hero stagger, viewport reveal, card micro-interaction, scroll progress, dan reduced-motion fallback.

## Development non-Docker

Development lokal memerlukan Node.js 22+ dan PostgreSQL 15+.

```bash
npm install
npm test
npm run dev
```

Vite berjalan pada port 5173 dan mem-proxy `/api` ke aplikasi Express port 5006.

Dokumentasi arsitektur tersedia di [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## SEO dan domain produksi

Set `PUBLIC_URL` dan `APP_ORIGIN` ke origin HTTPS publik yang sama, lalu recreate container. Contoh: `https://www.domain-anda.id` tanpa path tambahan. Aplikasi menghasilkan HTML awal yang sudah berisi konten utama, canonical, Open Graph, Twitter Card, JSON-LD Organization/Service/FAQ, `/robots.txt`, `/sitemap.xml`, dan image sitemap. Halaman CMS diberi `noindex`.

Foto tetap tersimpan sebagai base64 di PostgreSQL, tetapi landing page mengambilnya melalui URL `/media/...` yang cacheable. Ini membuat payload JSON kecil, membantu performa, dan memberi crawler URL gambar yang stabil.

Setelah domain aktif:

1. Tambahkan properti domain ke Google Search Console.
2. Submit `https://domain-anda.id/sitemap.xml`.
3. Jalankan URL Inspection untuk halaman utama dan minta indexing.
4. Lengkapi profil Google Business, alamat layanan, dan konten lokal yang benar-benar relevan.

SEO teknis meningkatkan crawlability dan pemahaman mesin pencari, tetapi tidak menjamin peringkat pertama. Peringkat tetap bergantung pada relevansi konten, persaingan kata kunci, reputasi lokal, backlink, ulasan asli, dan pengalaman pengguna.
