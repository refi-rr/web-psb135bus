import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const esc = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const dataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

function assetDataUrl(filename, fallback) {
  try {
    const bytes = readFileSync(fileURLToPath(new URL(`./assets/${filename}`, import.meta.url)));
    return `data:image/webp;base64,${bytes.toString('base64')}`;
  } catch {
    return fallback;
  }
}

export function vehicleArt(label, color = '#f36b21', type = 'bus') {
  const windows = type === 'elf' ? 4 : 6;
  const windowSvg = Array.from({ length: windows }, (_, index) => {
    const x = 150 + index * (type === 'elf' ? 58 : 62);
    return `<rect x="${x}" y="92" width="48" height="45" rx="7" fill="#dceef2" opacity=".92"/>`;
  }).join('');
  return dataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 420">
    <defs><linearGradient id="bg" x1="0" x2="1"><stop stop-color="#fff7ef"/><stop offset="1" stop-color="#f2e7da"/></linearGradient><linearGradient id="body" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#9f3211"/></linearGradient></defs>
    <rect width="720" height="420" rx="32" fill="url(#bg)"/><circle cx="590" cy="55" r="130" fill="#fff" opacity=".55"/><path d="M40 302h640" stroke="#dfd4c8" stroke-width="4"/>
    <path d="M106 132c8-39 39-67 78-67h354c65 0 102 29 119 93l18 71v66H76v-84l30-79Z" fill="url(#body)"/>
    <path d="M108 151h478c31 0 55 21 62 49l9 37H87l21-86Z" fill="${color}"/>
    ${windowSvg}<path d="M105 151l27-58c8-17 25-28 44-28h40v72l-111 14Z" fill="#c6e0e5"/>
    <rect x="94" y="211" width="554" height="8" rx="4" fill="#fff" opacity=".58"/><rect x="116" y="235" width="124" height="11" rx="5" fill="#fff" opacity=".4"/>
    <circle cx="190" cy="295" r="49" fill="#26201d"/><circle cx="190" cy="295" r="24" fill="#aeb4b5"/><circle cx="563" cy="295" r="49" fill="#26201d"/><circle cx="563" cy="295" r="24" fill="#aeb4b5"/>
    <rect x="84" y="250" width="38" height="25" rx="7" fill="#ffe196"/><rect x="640" y="250" width="26" height="24" rx="6" fill="#ef3a2d"/>
    <text x="360" y="373" text-anchor="middle" font-family="Arial,sans-serif" font-size="25" font-weight="700" fill="#3a2419">${esc(label)}</text>
  </svg>`);
}

export const initialContent = {
  brand: { name: '135 Trans', shortName: '135', legalName: 'PT PSB Satu Tiga Lima Trans', tagline: 'Teman Perjalanan Tanpa Batas', phone: '+62 812-9449-6145', whatsapp: '6281294496145', email: 'halo@135trans.id', address: 'Indonesia', instagram: '@135trans' },
  hero: { eyebrow: 'Perjalanan Nyaman Dimulai Di Sini', title: 'Sewa Bus & Elf untuk', accent: 'Setiap Cerita Perjalanan', description: 'Armada terawat, pengemudi berpengalaman, dan perjalanan fleksibel untuk wisata, perusahaan, sekolah, keluarga, hingga kebutuhan custom Anda.', primaryLabel: 'Cek Ketersediaan', secondaryLabel: 'Lihat Armada', image: assetDataUrl('hero-bus-135-trans.webp', vehicleArt('Bus Pariwisata Premium', '#f36b21', 'bus')), alt: 'Bus pariwisata premium 135 Trans untuk perjalanan rombongan' },
  stats: [{ value: '24/7', label: 'Layanan responsif' }, { value: '20+', label: 'Pilihan armada' }, { value: '100%', label: 'Jadwal fleksibel' }, { value: 'Jawa–Bali', label: 'Cakupan perjalanan' }],
  process: [{ title: 'Ceritakan kebutuhan', text: 'Isi rute, tanggal, dan jumlah penumpang Anda.' }, { title: 'Pilih armada', text: 'Kami rekomendasikan unit yang paling sesuai.' }, { title: 'Konfirmasi jadwal', text: 'Setujui penawaran dan detail titik jemput.' }, { title: 'Berangkat nyaman', text: 'Tim kami memastikan perjalanan berjalan lancar.' }],
  about: { eyebrow: 'Kenapa 135 Trans', title: 'Perjalanan yang rapi, aman, dan terasa personal.', description: 'Kami memahami bahwa setiap rombongan punya kebutuhan berbeda. Karena itu, rute, titik jemput, durasi, dan fasilitas dapat disesuaikan sejak awal.', image: assetDataUrl('about-comfort-135-trans.webp', vehicleArt('Elf Long Custom', '#252525', 'elf')), alt: 'Interior armada 135 Trans yang nyaman untuk perjalanan wisata' },
  gallery: [
    { title: 'Kabin nyaman', description: 'Kursi yang nyaman untuk perjalanan dekat maupun antarkota.', image: assetDataUrl('interior-premium-135-trans.webp', ''), alt: 'Interior kursi premium bus pariwisata 135 Trans' },
    { title: 'Hiburan perjalanan', description: 'Fasilitas hiburan untuk menemani perjalanan rombongan.', image: assetDataUrl('entertainment-bus-135-trans.webp', ''), alt: 'Fasilitas layar hiburan di dalam bus 135 Trans' },
    { title: 'Perlengkapan keselamatan', description: 'Detail keselamatan tersedia dan diperiksa sebelum keberangkatan.', image: assetDataUrl('safety-bus-135-trans.webp', ''), alt: 'Perlengkapan keselamatan pada bus pariwisata 135 Trans' }
  ],
  cta: { eyebrow: 'Butuh perjalanan custom?', title: 'Rute khusus, banyak titik jemput, atau perjalanan beberapa hari?', description: 'Konsultasikan kebutuhan Anda. Tim kami akan menyusun opsi armada dan perjalanan yang paling masuk akal.', buttonLabel: 'Konsultasi via WhatsApp' },
  seo: { title: '135 Trans | Sewa Bus Pariwisata & Elf untuk Perjalanan Custom', description: 'Sewa bus pariwisata dan elf 135 Trans untuk wisata, perusahaan, sekolah, keluarga, antar kota, dan perjalanan custom. Konsultasikan rute dan jadwal Anda.', keywords: 'sewa bus pariwisata, rental bus, sewa elf, bus wisata, charter bus, perjalanan rombongan' }
};

export const initialFleet = [
  { name: 'Big Bus 50 Seat', category: 'Bus Pariwisata', capacity: 50, price: 'Mulai Rp3.500.000', description: 'Kabin lega untuk rombongan besar dan perjalanan antarkota.', features: ['AC', 'Reclining seat', 'Karaoke', 'Bagasi luas'], color: '#f36b21', type: 'bus', image: assetDataUrl('big-bus-135-trans.webp', '') },
  { name: 'Medium Bus 33 Seat', category: 'Bus Pariwisata', capacity: 33, price: 'Mulai Rp2.500.000', description: 'Lincah dan nyaman untuk perjalanan wisata maupun kegiatan kantor.', features: ['AC', 'Audio', 'Bagasi', 'USB charger'], color: '#212121', type: 'bus', image: assetDataUrl('medium-bus-135-trans.webp', '') },
  { name: 'Elf Long 19 Seat', category: 'Elf', capacity: 19, price: 'Mulai Rp1.400.000', description: 'Pilihan efisien untuk keluarga besar dan rombongan kecil.', features: ['AC', 'Reclining seat', 'Audio', 'Flexible pickup'], color: '#e7a52c', type: 'elf', image: assetDataUrl('elf-long-135-trans.webp', '') },
  { name: 'Hiace Premio 14 Seat', category: 'Premium Van', capacity: 14, price: 'Mulai Rp1.800.000', description: 'Kabin premium untuk perjalanan bisnis dan keluarga.', features: ['Captain seat', 'AC', 'USB charger', 'Bagasi'], color: '#7c7066', type: 'elf' }
];

export const initialFeatures = [
  { icon: 'shield', title: 'Armada Terawat', description: 'Pemeriksaan unit dilakukan rutin sebelum keberangkatan.' },
  { icon: 'users', title: 'Pengemudi Profesional', description: 'Pengemudi berpengalaman dan memahami rute perjalanan.' },
  { icon: 'map', title: 'Rute Fleksibel', description: 'Titik jemput dan itinerary dapat disesuaikan kebutuhan.' },
  { icon: 'badge', title: 'Harga Transparan', description: 'Rincian biaya dibicarakan sejak awal tanpa kejutan.' }
];

export const initialAreas = [
  { name: 'Jakarta & Sekitarnya', description: 'Penjemputan Jabodetabek untuk berbagai tujuan.' },
  { name: 'Jawa Barat', description: 'Bandung, Puncak, Pangandaran, dan rute pilihan lainnya.' },
  { name: 'Jawa Tengah & DIY', description: 'Semarang, Solo, Yogyakarta, Dieng, dan sekitarnya.' },
  { name: 'Jawa Timur & Bali', description: 'Malang, Surabaya, Banyuwangi hingga Bali.' }
];

export const initialFaqs = [
  { question: 'Bagaimana cara melakukan pemesanan?', answer: 'Isi formulir permintaan perjalanan atau hubungi WhatsApp. Tim kami akan mengecek unit dan mengirimkan penawaran.' },
  { question: 'Apakah rute dan titik jemput bisa disesuaikan?', answer: 'Bisa. Sampaikan semua titik jemput, tujuan, serta itinerary agar kami dapat menghitung kebutuhan perjalanan dengan tepat.' },
  { question: 'Apa saja yang termasuk dalam harga sewa?', answer: 'Komponen harga bergantung pada rute dan durasi. Penawaran akan merinci armada, pengemudi, BBM, tol, parkir, dan akomodasi bila diperlukan.' },
  { question: 'Berapa lama sebaiknya memesan sebelum berangkat?', answer: 'Sebaiknya 7–14 hari sebelumnya, terutama saat akhir pekan atau musim liburan. Pemesanan mendadak tetap dapat ditanyakan sesuai ketersediaan.' }
];

export const initialTestimonials = [
  { name: 'Contoh Pelanggan', role: 'Perjalanan keluarga', quote: 'Contoh ulasan: proses konsultasi mudah dan armada dipilih sesuai jumlah rombongan.', isSample: true },
  { name: 'Contoh Perusahaan', role: 'Kegiatan kantor', quote: 'Contoh ulasan: koordinasi titik jemput tertata dan tim responsif selama perjalanan.', isSample: true },
  { name: 'Contoh Komunitas', role: 'Wisata antarkota', quote: 'Contoh ulasan: perjalanan rombongan terasa nyaman dengan jadwal yang fleksibel.', isSample: true }
];
