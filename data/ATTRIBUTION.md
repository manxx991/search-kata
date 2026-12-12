# Atribusi data

Versi dataset: dataset-5 (152.190 kata unik). Dibangun 2026-12-12 dengan `scripts/build-dataset.mjs` dari snapshot tetap yang checksum-nya tercatat di `data/manifest.json`.

Dataset ini adalah gabungan terkurasi dari enam keluarga sumber. Setiap kata unik disimpan satu kali: kata yang sama dari beberapa sumber digabung dalam satu entri (peta berkunci kata ternormalisasi NFC + huruf kecil), dengan daftar sumber, jumlah dukungan, label ragam, dan kategori di `data/provenance.json`. Tidak ada entri dari KBBI, dan tidak ada definisi yang disalin.

## Sumber

- Kaikki.org, ekstraksi Wiktionary edisi Bahasa Indonesia: https://kaikki.org/idwiktionary/ dan https://kaikki.org/dictionary/Indonesian/ (data mentah: https://dumps.wikimedia.org/idwiktionary/). Lisensi data Wiktionary: CC BY-SA dan GFDL. Snapshot `kaikki-id.jsonl` menggabungkan dua ekstraksi kaikki.org: edisi idwiktionary (52.716 entri) dan kamus bahasa Indonesia hasil ekstraksi enwiktionary (40.742 entri).
- Shiberu, daftar frekuensi kata bahasa Indonesia 2026: https://shiberu.app/indonesian-frequency-list. Lisensi CC BY-SA 4.0. Kredit wajib: "2026 by Shiberu (https://shiberu.app/indonesian-frequency-list), licensed under CC BY-SA 4.0." Snapshot `id-frequency-2026.tsv`.
- Wordnet Bahasa (Indonesian), versi 2.0, melalui Open Multilingual Wordnet: https://wn-msa.sourceforge.net/ dan https://github.com/omwn/omw-data. Lisensi MIT. Snapshot `omw-id.xml`. Sitasi: Nurril Hirfana Mohamed Noor, Suerya Sapuan dan Francis Bond. 2011. Creating the open Wordnet Bahasa. PACLIC 25, hlm. 258-267.
- wordfreq (daftar frekuensi korpus bahasa Indonesia): https://github.com/rspeer/wordfreq. Lisensi CC BY-SA 4.0. Snapshot `wordfreq-id.txt` adalah seluruh daftar `iter_wordlist('id')` yang dipublikasikan (31.188 entri). Daftar wordfreq untuk `id` habis pada sekitar 31 ribu entri, jadi ini batas sumbernya, bukan batas pilihan.
- OpenSubtitles 2018 (bahasa Indonesia) melalui FrequencyWords: https://github.com/hermitdave/FrequencyWords, daftar `content/2018/id/id_full.txt`. Isi data CC BY-SA 4.0 (kode MIT). Kredit: subtitle dari OpenSubtitles (https://www.opensubtitles.org/), daftar dibuat FrequencyWords (hermitdave). Snapshot `id-full.txt`, hanya token dengan kemunculan minimal 2.
- Leipzig Corpora Collection, bahasa Indonesia: https://wortschatz.uni-leipzig.de/en/download/Indonesian, berkas dari https://downloads.wortschatz-leipzig.de/corpora/. Lisensi CC BY 4.0. Empat korpus dipakai: `ind_news_2022_300K`, `ind_news_2023_100K`, `ind_news_2023_300K`, dan `ind_wikipedia_2021_1M` (build 2024-12-05). Kredit: Leipzig Corpora Collection, Universität Leipzig, CC BY 4.0. Snapshot berupa berkas `-words.txt` tiap korpus.

Daftar frekuensi bahasa Inggris (wordfreq `en`, 60.000 teratas) dipakai hanya sebagai penyaring kata yang mirip Inggris dan tidak menjadi sumber keluaran. Snapshot `en-top-60k.txt` dicatat di manifest agar build dapat direproduksi.

## Ditolak

- Kamus Indonesia Hunspell/LibreOffice `id_ID.dic` (https://github.com/LibreOffice/dictionaries/tree/master/id, versi kamus 2, 2022). Berkas data kamusnya berlisensi LGPL-3.0-only: `LICENSE-dict` menyatakannya, header SPDX di `id_ID.aff` mengulanginya, dan `README-dict.adoc` menyebut lisensi itu untuk seluruh paket. Dataset ini dirilis CC BY-SA 4.0, dan daftar kata turunannya akan menjadi covered work di bawah LGPL, yang tidak diadopsi rilis ini. Daftar lemma-nya juga diperiksa terhadap KBBI edisi 3, yang tidak disalin proyek ini.
- Kateglo (https://github.com/ivanlanin/kateglo): isi berlisensi CC BY-NC-SA 3.0. Ketentuan non-komersial tidak sesuai distribusi terbuka yang direncanakan.
- Sastrawi (https://github.com/sastrawi/sastrawi, diperiksa 2026-12-12): repositori MIT, tetapi README-nya menyatakan daftar kata dasar berasal dari kateglo.com dengan lisensi CC BY-NC-SA 3.0. Ketentuan non-komersial tidak sesuai rilis terbuka CC BY-SA yang direncanakan, jadi data dikeluarkan dari dataset-5. Tidak ada entri yang bersumber Sastrawi; kata yang juga ada di sumber lain tetap ada hanya karena sumber itu. Izin khusus dari pemegang hak diperlukan untuk memasukkannya.
- Tatoeba (ekspor kalimat bahasa Indonesia, CC BY 2.0 FR): dinilai sebagai sumber kata; isinya kalimat, bukan daftar kata, dan hanya 44 token baru pada kemunculan minimal 2 yang sebagian besar nama kontributor. Tidak dipakai.
- Wikidata Lexemes bahasa Indonesia (CC0, 20.886 leksem): hanya 214 lema Latin baru, bentuknya sebagian besar paradigma ka/ku/di/ter yang sudah ada di dataset, plus rantai enklitik yang dihasilkan mekanis (dipertanggungjawabkannyalah). Rasio cakupan unik terhadap derau terlalu kecil. Tidak dipakai.
- geovedi/indonesian-wordlist (public domain): sebagian besar daftar sandi tanpa pemeriksaan bahasa; sudah ditolak di dataset-4.
- Kamus Alay / Colloquial Indonesian Lexicon (MIT): sisi alay adalah variasi ejaan informal (yg, bgt), sisi formalnya bersumber dari KBBI. Bukan sumber kata baru.

## Sumber diperiksa, belum digabungkan

- Contek Sambung Kata (https://www.contek-sambungkata.web.id/, https://contek-sambung-kata.vercel.app, oleh MizuuDev/Tim NepuhSoft), diperiksa 2026-12-12. Basis data kata tersedia publik per huruf di kamus/database/{a-z}.json (108.344 baris unik). Penyedia menyebut sumber KBBI dan meminta atribusi creator dipertahankan, tetapi tidak ada lisensi atau izin redistribusi yang ditemukan. Penggabungan ditahan sampai pemilik produk mencatat izin spesifik. Pipeline: scripts/contek-dataset.mjs. Bukti: integrations/contek-sambungkata/bulk-verification.json.

## Kurasi

Aturan lengkap ada di `data/manifest.json` (bagian curation) dan alasan per kata di `data/provenance.json`.

- Dukungan dihitung per keluarga sumber; mirror dari basis yang sama dihitung satu kali. Tiga korpus Leipzig (berita dan Wikipedia) adalah satu keluarga.
- Setiap kata unik disimpan satu kali. `support` di provenance mencatat berapa keluarga sumber mendukungnya (1 sampai 6).
- Satu sumber sudah cukup. Jumlah dukungan adalah sinyal kualitas, bukan syarat masuk.
- Kaikki: POS character, symbol, unknown, prefix, suffix, infix, circumfix, morpheme, root ditahan. Nama diri (POS name) dan frasa (phrase, prep_phrase, proverb) ditahan dan dihitung terpisah. Sense bertanda error atau error-lua-exec ditahan.
- Bentuk form-of (berimbuhan atau turunan yang tercatat), kata ragam (archaic, obsolete, rare, dated, dialectal, slang, dan seterusnya) diterima dan diberi label ragam di provenance. Tag form-of tidak pernah menjadi alasan penolakan otomatis. Singkatan Kaikki diterima dengan kategori `abbreviation`.
- Hanya kata tunggal berhuruf Latin dan bentuk bertanda hubung yang lolos: setiap bagian adalah kata (minimal 2 huruf) atau klitik (nya, ku, mu, kah, lah, pun) setelah bagian pertama. Bentuk ulang (rumah-rumahan), gabungan (asal-usul), dan pola menyambung (tarik-menarik) diterima; `acara-nya`, `hari-h`, dan frasa asing seperti `tête-à-tête` ditahan.
- Bentuk tanpa vokal (xl, bbm) atau satu huruf berulang (xx) ditahan sebagai singkatan, kecuali Kaikki mencatatnya sebagai entri singkatan.
- Bentuk yang di semua sumber selalu berhuruf kapital awal ditahan sebagai kemungkinan nama diri.
- OpenSubtitles: token butuh kemunculan minimal 2, dan kata yang masuk daftar 60.000 kata Inggris teratas hanya diterima bila ada bukti Indonesia dari sumber lain. Token yang hanya didukung OpenSubtitles dan tidak pernah muncul (dalam bentuk apa pun) di korpus prosa Indonesia ditahan sebagai kemungkinan nama atau salah ketik. Frekuensi adalah sinyal pemakaian, bukan bukti kata.
- Leipzig: token butuh kemunculan minimal 2 dengan penyaring Inggris yang sama.
- Tidak ada imbuhan yang dihasilkan otomatis; setiap entri tercatat di sumbernya.

Jumlah dukungan sumber bukan sertifikat kebakuan. Daftar kata yang diterima setiap permainan dapat berbeda. Keterbatasan yang diketahui: token korpus tetap bersumber teks nyata, jadi bahasa campuran dan salah ketik yang muncul berulang masih bisa lolos; penyaringan bentuk, vokal, dan prosa menahan sebagian besar derau.

## Lisensi keluaran

Keluaran gabungan mengikuti CC BY-SA 4.0 karena data CC BY-SA harus dipertahankan ShareAlike-nya. Entri Wordnet Bahasa berlisensi MIT dan kompatibel dengan rilis gabungan ini. Data Sastrawi (Kateglo CC BY-NC-SA) dikeluarkan dari dataset. Data Leipzig CC BY 4.0 kompatibel dengan rilis BY-SA selama atribusi dan ShareAlike dipenuhi. Lisensi kode pengolah tidak menggantikan lisensi datanya. Nama brand dan lisensi final belum ditetapkan pemilik produk.
