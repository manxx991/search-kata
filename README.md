# Pencarian Kata

Website statis pencarian awalan bahasa Indonesia. Masukkan satu huruf, perpanjang awalan, atau tampilkan kandidat berikutnya per 20 kata. Setiap kata dapat ditandai terpakai (disembunyikan dari hasil, disimpan lokal, dapat ditampilkan kembali atau direset) untuk membantu permainan teka-teki. Mendukung tema sistem dan penggantian manual, validasi, keyboard, serta reduced motion.

## Menjalankan

Dari folder proyek, jalankan `python -m http.server 4173 --bind 127.0.0.1`, lalu buka `http://127.0.0.1:4173/` di browser. Gunakan server HTTP karena dataset dimuat dari berkas JSON. Tidak ada build aplikasi yang diperlukan.

## Data

Data adalah gabungan terkurasi (dataset-5, 152.190 kata) dari Kaikki/Wiktionary (dua ekstraksi), Shiberu, Wordnet Bahasa, wordfreq, OpenSubtitles via FrequencyWords, dan Leipzig Corpora Collection. Kata duplikat dari beberapa sumber disimpan satu entri. Lihat data/ATTRIBUTION.md, data/manifest.json, dan data/provenance.json.

### Membangun ulang dataset

Unduh snapshot sumber (URL di data/manifest.json), simpan di satu folder sebagai `kaikki-id.jsonl` (gabungan dua ekstraksi kaikki.org), `id-frequency-2026.tsv`, `omw-id.xml`, `wordfreq-id.txt` (seluruh daftar `iter_wordlist('id')`), `id-full.txt`, `leipzig-ind_news_2022_300K-words.txt`, `leipzig-ind_news_2023_100K-words.txt`, `leipzig-ind_news_2023_300K-words.txt`, `leipzig-ind_wikipedia_2021_1M-words.txt`, dan `en-top-60k.txt` (wordfreq `en` 60.000 teratas, hanya penyaring), lalu jalankan `node scripts/build-dataset.mjs <folder-snapshot>`. Periksa hasil dengan `node scripts/check-dataset.mjs` (tambahkan `KATAKATA_SNAPSHOT=<folder>` untuk memverifikasi checksum). Aturan kurasi bersama ada di `scripts/curation-rules.mjs`. Konteks Contek Sambung Kata (sumber bergerbang lisensi) ada di `integrations/contek-sambungkata/README.md` dan `scripts/contek-dataset.mjs`.

## Animasi

GSAP mengatur transisi status hasil dan tambahan baris. Motion mengatur respons tekan tombol. Lenis mengatur scroll desktop jika perangkat dan preferensi gerak mengizinkan. Impor terpisah membuat pencarian tetap berfungsi bila animasi gagal dimuat. Versi dan lisensi ada di THIRD_PARTY.md.

## Integrasi API Contek Sambung Kata

Client dan referensi lokal tersedia di [integrations/contek-sambungkata/README.md](integrations/contek-sambungkata/README.md). Jalankan `node integrations/contek-sambungkata/cek-kata.mjs mantan` untuk memeriksa satu kata melalui layanan online. Folder integrasi juga memuat OpenAPI tidak resmi, sumber dokumentasi, dan contoh respons yang diperiksa. Integrasi ini belum dipasang pada UI atau digabungkan ke dataset.

Basis data bulk per huruf (`kamus/database/{a-z}.json`) sudah diperiksa: 26 berkas, 108.344 baris unik, 43.382 di antaranya belum ada di dataset lokal. Penyedia hanya meminta atribusi creator, tanpa lisensi atau izin redistribusi yang ditemukan, jadi penggabungan ditahan. `scripts/contek-dataset.mjs <folder-snapshot>` memvalidasi snapshot dan menghitung irisan; snapshot hanya disimpan bila izin tercatat lewat `CONTEK_PERMISSION`. Bukti ada di `integrations/contek-sambungkata/bulk-verification.json`.

## GitHub Pages

Publikasikan folder proyek sebagai situs statis melalui pengaturan Pages repository. Path CSS, JavaScript, vendor, dan data relatif sehingga mendukung subpath repository. Publikasi belum dijalankan. Jangan menganggap data demonstrasi sebagai dataset kamus produksi.
