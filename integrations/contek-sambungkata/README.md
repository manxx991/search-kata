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

Snapshot referensi A sampai Z tersedia lokal di `local-data/contek-sambungkata/snapshot-2026-12-12/`: 26 berkas asli, gabungan `words.json`, daftar `words.txt`, manifest, dan SHA256SUMS. Berisi 108.344 kata unik dari snapshot lokal yang sudah tersedia; checksum semua berkas sumber cocok dengan laporan sebelumnya. Folder local-data diabaikan Git. Pengumpulan lokal dapat dijalankan lewat `node scripts/collect-contek-local.mjs --out <folder-baru>`; gunakan `--from-snapshot <folder>` dan `--source-report <json>` untuk menyalin snapshot yang diverifikasi tanpa mengunduh ulang. Proses ini tidak mengubah dataset aktif.

Penyedia meminta field creator dipertahankan sebagai atribusi ("Watermark creator pada response harap tidak dihapus"). Dokumentasi mengklaim sumber KBBI, akses gratis, dan tanpa API key. Pernyataan tersebut bukan bukti izin redistribusi keseluruhan kamus.

Status lisensi bulk dataset (diperiksa 2026-12-12): jalur publik kamus/database/{a-z}.json tersedia (26 berkas, 108.344 baris unik, HTTP 200). Tidak ada lisensi, syarat, atau izin redistribusi yang ditemukan di situs maupun halaman dokumentasi API. Karena itu penggabungan ke data/words.json DITAHAN. Detail dan checksum ada di bulk-verification.json dan laporan dataset.

Pipeline: scripts/contek-dataset.mjs <folder-snapshot> menyimpan snapshot (bila izin tercatat lewat env CONTEK_PERMISSION), memvalidasi, dan menghitung irisan dengan dataset. Tanpa izin, skrip hanya membaca snapshot yang ada dan menolak menggabungkan. Respons TIDAK dari API tidak pernah menghapus kata lokal; perbedaannya dicatat untuk peninjauan.

## Penggunaan lokal

Snapshot tersimpan dan penggabungan lokal ada di local-data/ (diabaikan Git). Pipeline: scripts/build-local-merged.mjs; hasil: local-data/dataset-merged/ (words.json, manifest.json, provenance.json, ATTRIBUTION.md, held-entries.json, serve-merged.mjs, README.md). Jalankan server lokal dengan node local-data/dataset-merged/serve-merged.mjs lalu buka http://127.0.0.1:4174/. Gate rilis publik tetap berlaku: data/words.json tidak diubah dan snapshot Contek tidak boleh masuk artefak rilis.
