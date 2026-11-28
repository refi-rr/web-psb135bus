export function buildRequestOptions(options = {}) {
  const { headers = {}, ...requestOptions } = options;
  return {
    credentials: 'same-origin',
    ...requestOptions,
    headers: {
      'Content-Type': 'application/json',
      ...headers
    }
  };
}

export async function api(url, options = {}) {
  const response = await fetch(url, buildRequestOptions(options));
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || (response.status === 413
      ? 'Data gambar terlalu besar. Pilih ulang gambar agar dikompresi otomatis.'
      : 'Permintaan gagal.'));
  }
  return payload;
}
