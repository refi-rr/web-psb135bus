const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s().-]{7,20}$/;
const IMAGE_RE = /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

export function cleanText(value, max = 500) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function validateInquiry(input = {}) {
  const data = {
    name: cleanText(input.name, 100),
    phone: cleanText(input.phone, 30),
    email: cleanText(input.email, 150),
    tripDate: cleanText(input.tripDate, 20),
    passengers: Number(input.passengers || 0),
    destination: cleanText(input.destination, 180),
    vehicle: cleanText(input.vehicle, 100),
    message: cleanText(input.message, 1000)
  };
  const errors = [];
  if (data.name.length < 2) errors.push('Nama minimal 2 karakter.');
  if (!PHONE_RE.test(data.phone)) errors.push('Nomor WhatsApp tidak valid.');
  if (data.email && !EMAIL_RE.test(data.email)) errors.push('Email tidak valid.');
  if (!data.destination) errors.push('Tujuan perjalanan wajib diisi.');
  if (!Number.isInteger(data.passengers) || data.passengers < 1 || data.passengers > 200) errors.push('Jumlah penumpang harus 1–200.');
  return { data, errors };
}

export function validateImageData(value, maxBytes = 4 * 1024 * 1024) {
  if (value === '' || value == null) return true;
  if (typeof value !== 'string' || !IMAGE_RE.test(value)) return false;
  const encoded = value.slice(value.indexOf(',') + 1);
  return Math.ceil(encoded.length * 0.75) <= maxBytes;
}

export function safeJson(value, fallback) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  return fallback;
}
