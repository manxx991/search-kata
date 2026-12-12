# Contek Sambung Kata: integrasi lokal

Disimpan 12 Desember 2026. Folder ini berisi client ES module, contoh respons, dan referensi OpenAPI yang disusun dari dokumentasi publik serta pemeriksaan langsung.

## Jalankan

Memerlukan Node.js 20.3 atau lebih baru dengan fetch bawaan. Perintah ini memanggil layanan remote:

```powershell
node integrations/contek-sambungkata/cek-kata.mjs mantan
```

Penggunaan dari JavaScript:

```js
import { cekKata } from './integrations/contek-sambungkata/client.mjs';

const response = await cekKata('mantan');
console.log(response.hasil);
console.log(response.creator);
```

Gunakan di browser melalui script type=module dari server HTTP. Client tetap menyertakan creator pada hasil dan menyediakan timeout, pembatalan, validasi input, serta error HTTP/JSON. Hasil TIDAK adalah hasil pencarian normal, bukan kegagalan jaringan.

## Referensi API

- [Dokumentasi penyedia](https://www.contek-sambungkata.web.id/kamus/docsapi/)
- [Referensi lokal](docs/api.md)
- [OpenAPI lokal](openapi.json), disusun di proyek ini; bukan spesifikasi resmi penyedia.
- [Bukti pemeriksaan](verification.json)
- Contoh respons berada di samples/.

Layanan ini memeriksa keberadaan satu kata. Integrasi aplikasi utama dan perubahan dataset belum dilakukan. Backend remote tidak disalin. Client membutuhkan internet; salinan dokumentasi dan contoh dapat dibaca lokal.

## Cakupan penggunaan data

Penyedia meminta field creator dipertahankan sebagai atribusi ("Watermark creator pada response harap tidak dihapus"). Dokumentasi mengklaim sumber KBBI, akses gratis, dan tanpa API key. Pernyataan tersebut bukan bukti izin redistribusi keseluruhan kamus.

Status lisensi bulk dataset (diperiksa 2026-12-12): jalur publik kamus/database/{a-z}.json tersedia (26 berkas, 108.344 baris unik, HTTP 200). Tidak ada lisensi, syarat, atau izin redistribusi yang ditemukan di situs maupun halaman dokumentasi API. Karena itu penggabungan ke data/words.json DITAHAN. Detail dan checksum ada di bulk-verification.json dan laporan dataset.

Pipeline: scripts/contek-dataset.mjs <folder-snapshot> menyimpan snapshot (bila izin tercatat lewat env CONTEK_PERMISSION), memvalidasi, dan menghitung irisan dengan dataset. Tanpa izin, skrip hanya membaca snapshot yang ada dan menolak menggabungkan. Respons TIDAK dari API tidak pernah menghapus kata lokal; perbedaannya dicatat untuk peninjauan.
