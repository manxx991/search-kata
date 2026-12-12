export const DEFAULT_ENDPOINT = 'https://contek-sambung-kata.vercel.app/api/kamus';

export class ContekApiError extends Error {
  constructor(message, { status = null, payload = null, cause } = {}) {
    super(message, { cause });
    this.name = 'ContekApiError';
    this.status = status;
    this.payload = payload;
  }
}

export async function cekKata(text, {
  endpoint = DEFAULT_ENDPOINT,
  timeoutMs = 10000,
  signal,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof text !== 'string') throw new TypeError('Kata harus berupa string.');
  const kata = text.trim().toLowerCase();
  if (!/^[a-z]+$/.test(kata)) {
    throw new TypeError('API ini menerima satu kata dengan huruf a-z.');
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new TypeError('Timeout harus positif.');
  const url = new URL(endpoint);
  if (url.protocol !== 'https:') throw new TypeError('Endpoint harus menggunakan HTTPS.');
  url.searchParams.set('text', kata);
  const timeout = AbortSignal.timeout(timeoutMs);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let response;
  try {
    response = await fetchImpl(url, { headers: { Accept: 'application/json' }, signal: requestSignal });
  } catch (cause) {
    throw new ContekApiError('Permintaan API gagal atau melewati batas waktu.', { cause });
  }
  let payload;
  try {
    payload = await response.json();
  } catch (cause) {
    throw new ContekApiError('API tidak mengembalikan JSON yang dapat dibaca.', { status: response.status, cause });
  }
  if (!response.ok) {
    throw new ContekApiError(typeof payload?.error === 'string' ? payload.error : 'API mengembalikan kesalahan HTTP.', { status: response.status, payload });
  }
  if (!payload || typeof payload.kata !== 'string' || !['ADA', 'TIDAK'].includes(payload.hasil) || typeof payload.creator !== 'string') {
    throw new ContekApiError('Struktur respons API tidak sesuai referensi lokal.', { status: response.status, payload });
  }
  return payload;
}
