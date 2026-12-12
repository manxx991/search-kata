# Referensi teknis API

Sumber: [dokumentasi penyedia](https://www.contek-sambungkata.web.id/kamus/docsapi/), diperiksa 12 Desember 2026.

## Permintaan

`GET https://contek-sambung-kata.vercel.app/api/kamus?text={kata}`

Parameter text wajib. Dokumentasi menyebut huruf a-z dan pencocokan tanpa membedakan kapitalisasi. Tidak diperlukan autentikasi. Domain utama juga merespons path yang sama saat diperiksa.

## Respons

| Field | Tipe | Arti |
| --- | --- | --- |
| kata | string | Bentuk kata yang diperiksa |
| hasil | string | ADA atau TIDAK |
| creator | string | Atribusi penyedia; pertahankan |

Kedua hasil memakai HTTP 200. Parameter hilang menghasilkan HTTP 400 dengan error, contoh, dan creator.

## Observasi langsung

- mantan: ADA; token contoh tanpa kecocokan: TIDAK.
- MANTAN dikembalikan sebagai mantan.
- mantan123 juga dikembalikan sebagai mantan. Client lokal menolak angka agar pemeriksaan tidak diam-diam mengubah maksud input.
- Respons JSON dan header Access-Control-Allow-Origin bernilai * pada permintaan sukses.

Penyedia menyebut tidak ada rate limit dan menyarankan cache. Itu keterangan penyedia, bukan jaminan ketersediaan. Batas panjang, SLA, error lain, serta preflight browser belum diverifikasi.

## Penyimpanan lokal

samples berisi respons observasi; verification.json mencatat permintaan dan status. openapi.json merekam kontrak yang diketahui dan asal buktinya. Tidak tersedia backend yang dapat dipasang offline dari dokumentasi ini.
