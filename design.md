# Design: Pencarian Kata Bahasa Indonesia

Versi 2.0 | 11 Desember 2026 | Spesifikasi target implementasi.

Meneruskan arah pratinjau: satu kolom, tinta gelap, aksen hijau, dan daftar kata tanpa kartu per kata. Revisi ini merinci sistem visual, tema, state, GSAP, Motion, serta Lenis. [PRD.md](PRD.md) menetapkan perilaku produk. UI sudah diimplementasikan; bukti yang tersedia dan keterbatasannya dicatat pada bagian 10.

## 1. Design Read

Reading this as: alat pencarian awalan untuk pemain teka-teki kata, dengan bahasa visual indeks kata yang mudah dipindai, ENERGY 1 / RHYTHM 1 / MOTION 2.

Mode Impeccable: **Operate**. Tujuannya menemukan kandidat, dengan kontrol yang familiar dan input yang langsung dapat dipakai.

| Keputusan | Alasan |
| --- | --- |
| Satu sumbu kiri untuk input dan hasil | Memindai kandidat tanpa berpindah panel |
| Satu kata per baris, alfabetis | Urutan stabil dan mudah dibaca |
| Awalan tebal dan hijau | Memperlihatkan hubungan input dengan hasil; motif khas produk |
| Font sistem sans-serif | Huruf dan kontrol familiar di ponsel, tanpa unduhan font |
| Tema sistem dengan penggantian manual | Konteks pemakaian diasumsikan memiliki pencahayaan beragam |
| Jarak dekat dalam kelompok, lega antarbagian | Hierarki terbaca tanpa tambahan kotak |
| ENERGY 1 / RHYTHM 1 | Menjaga konsentrasi melalui pola baca yang dapat diprediksi |
| MOTION 2 | Respons interaksi dan navigasi singkat, tanpa koreografi halaman |

Momen khas: mengetik satu huruf lalu melihat awalan itu ditebalkan pada kandidat yang cocok. Kejelasan mekanisme menjadi identitas; tidak diperlukan ilustrasi dekoratif.

## 2. Struktur halaman

| Bagian | Isi |
| --- | --- |
| Header | Pencarian Kata, tautan Tentang data, tombol tema |
| Pengantar | H1 `Mulai dari huruf awal.` dan paragraf singkat mempersempit awalan |
| Form | Label Huruf awal kata, ikon pencarian, input, Hapus, bantuan/validasi |
| Hasil | Judul awalan, total aktual, daftar atau state; tombol penambahan |
| Tentang data | Cakupan, versi, sumber aktual, atribusi yang tersedia |
| Footer | Keterangan singkat dan Kembali ke pencarian |

Header/footer memakai shell lebar; area kerja tetap satu kolom. Gunakan scroll dokumen, bukan scrollbar terpisah di daftar. Input menjadi pusat perhatian, H1 memberi orientasi. Hasil pertama ditargetkan terlihat pada viewport awal 390 x 844 dan 1440 x 900 untuk pencarian biasa; perlu dibuktikan melalui render.

## 3. Token warna

Nilai berikut adalah target semantik untuk kedua tema.

| Token | Terang | Gelap | Peran |
| --- | --- | --- | --- |
| `--paper` | `#F6F8F5` | `#111A15` | Latar halaman |
| `--surface` | `#FFFFFF` | `#18241D` | Latar input |
| `--ink` | `#18231D` | `#EDF4EE` | Judul dan kata |
| `--ink-soft` | `#536258` | `#C3D0C6` | Penjelasan |
| `--ink-quiet` | `#68756C` | `#A2B5A8` | Bantuan, jumlah, placeholder |
| `--line` | `#D9E0DA` | `#34483B` | Pemisah struktural |
| `--control-border` | `#819186` | `#748B7B` | Batas input |
| `--accent` | `#226B48` | `#8AD4A6` | Awalan cocok, aksi, caret |
| `--accent-strong` | `#164D33` | `#B1E7C5` | Keadaan aktif |
| `--accent-wash` | `#E9F2EC` | `#243C2D` | Hover tombol |
| `--focus` | `#32845A` | `#8AD4A6` | Outline keyboard |
| `--error` | `#8A3029` | `#FFB4A8` | Pesan kegagalan/validasi |

Strategi Restrained: netral bernuansa hijau dan satu aksen. Error hanya untuk kondisi yang perlu diperbaiki; tanpa hasil menggunakan tinta sekunder.

Perhitungan sRGB token: ink/paper terang 15,16:1; ink-soft/paper 6,04:1; ink-quiet/paper 4,52:1; ink-quiet/surface 4,83:1; accent/paper 6,02:1; control-border/surface 3,32:1. Gelap: ink/paper 15,88:1; ink-quiet/surface 7,42:1; control-border/surface 4,37:1. Ini perhitungan token, belum pengujian halaman ter-render. State lain tetap diperiksa pada latar aktual.

## 4. Tipografi dan spasi

Font: `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`. Bobot 400/500/600/700. Ukuran dalam rem, berubah melalui breakpoint yang jelas, tanpa interpolasi viewport pada H1.

| Peran | Desktop | Ponsel | Line-height / bobot |
| --- | --- | --- | --- |
| H1 | 2rem | 1.75rem | 1.2 / 600 |
| H2 hasil | 1.125rem | 1.125rem | 1.4 / 600 |
| Penjelasan | 1rem | 1rem | 1.6 / 400 |
| Input | 1.125rem | 1rem | 1.5 / 500 |
| Kata | 1.125rem | 1.0625rem | 1.5 / 400; awalan 700 |
| Label/tombol | 0.875rem | 0.875rem | 1.5 / 600 |
| Bantuan/metadata | 0.8125rem | 0.8125rem | 1.55 / 400 |

Tracking judul -0.025em, teks lain normal. Paragraf maksimal 65ch. Angka jumlah memakai tabular numerals.

Skala jarak: 4/8/12/16/24/32/48/64 px, diterapkan dalam rem. Label ke input 8 px, input ke bantuan 8 px, bantuan ke hasil 32 px, hasil ke informasi data 48 px. Jarak antarbagian lebih besar daripada jarak judul ke isinya.

## 5. Responsif

| Lebar | Aturan |
| --- | --- |
| 320 sampai 639 px | Gutter 20 px; header membungkus bila perlu; main dimulai 32 px setelah header |
| 640 sampai 1023 px | Gutter 24 px; main maksimal 760 px; jarak awal 48 px |
| 1024 px ke atas | Shell maksimal 1184 px; main maksimal 760 px; jarak awal 64 px |

Header minimum 64 px, tanpa tinggi tetap yang memotong konten. Target sentuh semua kontrol/tautan minimal 44 x 44 px melalui padding. Input gabungan sekitar 64 px. Baris kata minimum 48 px, bisa bertambah untuk kata panjang.

Jumlah hasil dapat turun ke baris baru. Query panjang dan kata panjang membungkus aman. Tidak ada overflow hidden pada body untuk menutupi cacat. Header 320 px tetap menyediakan nama, informasi data, dan tema tanpa menu tambahan.

## 6. Komponen dan state

### Pencarian

Label terlihat `Huruf awal kata`; placeholder `Contoh: ba`; bantuan `Pencarian dimulai setelah satu huruf.` Gunakan input search native. Ikon pencarian SVG sekitar 20 px, stroke sekitar 1,8 px; dekoratif untuk pembaca layar. Ikon membantu mengenali tugas, bukan ornamentasi.

Radius input 10 px, tombol 6 px. Latar solid; tidak ada bayangan panel. Hover mempertegas batas, fokus memakai outline 3 px offset 3 px yang tampil segera. Jangan menghapus outline tanpa pengganti yang bekerja pada browser sasaran.

Hapus tersedia saat input berisi teks. Tidak ada autofocus awal yang membuka keyboard ponsel tanpa permintaan. Nilai produksi kosong; contoh `b` hanya untuk demonstrasi berlabel.

### Hasil dan penambahan

Gunakan ul/li. Baris kata tidak memiliki pointer, hover, panah, atau aksi detail pada teksnya; satu-satunya aksi per baris adalah tombol penanda kata terpakai (lihat di bawah). Awalan cocok menggunakan strong dan accent, tanpa mengubah bentuk kata sumber.

Judul saat aktif `Kata berawalan “{query}”` (atau `Kata mirip awalan “{query}”` / `Kata yang memuat “{query}”` saat fallback dipakai); saat kosong `Hasil pencarian`. Total dihitung dari kecocokan aktual dan mengikuti mode tampil/sembunyi (`{n} tersedia` vs `{n} kata`). Tombol `Tampilkan 20 kata lagi` mengikuti aturan PRD. Fokus tidak boleh hilang ke body: bila tombol dihapus setelah hasil terakhir, arahkan fokus programatis ke tombol baris pertama yang baru ditambahkan; jangan membuat semua baris menjadi tab stop permanen.

### Penanda kata terpakai

Toolbar tipis di atas daftar (hanya tampil saat ada tanda): jumlah `{n} kata terpakai`, checkbox native `Sembunyikan kata terpakai` (aktif default), dan tombol `Reset semua tanda`. Tombol `Reset tanda` yang sama juga muncul di navbar selama ada tanda, agar reset terjangkau tanpa menggulir; keduanya menjalankan aksi yang sama. Setiap baris memiliki tombol outline `Tandai terpakai` / `Batalkan tanda`, lebar tetap sekitar 8,5rem agar kolom kata tidak melompat.

Kata terpakai yang ditampilkan memakai tag `terpakai` kecil berbatas garis plus coretan pada teks; awalan tidak lagi hijau pada baris terpakai. Tag dan coretan adalah penanda non-warna (teks + dekorasi), jadi status tidak hanya dibedakan oleh warna. Kedua tema memakai token yang sama: tag `--ink-quiet` di atas `--paper`, tombol `--accent-strong` dengan batas `--control-border`.

State khusus `all-used`: judul menjelaskan bahwa semua kandidat awalan sudah terpakai, detail menyarankan menampilkan kata terpakai atau reset, dan dua tombol aksi disediakan. Hitungan menampilkan `0 dari {n} tersedia`.

Setelah menandai, fokus pindah ke tombol baris terdekat yang masih tersedia; bila daftar habis, ke input. Semua perubahan diumumkan lewat live region yang sama. Tanda disimpan di `localStorage` kunci `kata-used-v1` dengan skema berversi; isi rusak atau skema tak dikenal diabaikan dan fitur tetap bekerja selama sesi. Reset hanya menghapus kunci penanda, bukan preferensi tema.

### Tema

Awal mengikuti prefers-color-scheme. Tombol berlabel aksi `Gunakan tema gelap` atau `Gunakan tema terang`. Pilihan manual menggantikan preferensi sistem dan disimpan lokal bila tersedia. Bila penyimpanan gagal, tema tetap dapat diubah selama sesi. Sebelum pilihan manual, perubahan tema sistem diterapkan langsung.

Terapkan ke input, placeholder, selection, hover, invalid, error, dan fokus. Jangan menambah transisi warna seluruh halaman yang panjang.

### Copy semua keadaan

| Keadaan | Teks / tampilan |
| --- | --- |
| Awal | `Ketik satu huruf untuk melihat kata yang cocok.` |
| Loading | `Memuat daftar kata…` dan placeholder baris statis |
| Hasil | Total dan kata aktual |
| Tanpa hasil | `Belum ada kata berawalan “{query}” di daftar.` lalu `Coba kurangi huruf atau periksa ejaan.` |
| Format invalid | `Gunakan huruf saja, tanpa angka atau tanda baca.` |
| Terlalu panjang | `Gunakan paling banyak 64 karakter.` |
| Gagal data | `Daftar kata gagal dimuat. Periksa koneksi lalu coba lagi.` dengan Coba lagi |
| JavaScript mati | `Aktifkan JavaScript untuk menggunakan pencarian.` |
| Demo | `Kata contoh untuk pratinjau. Dataset utama belum dipasang.` |
| Semua terpakai | `Semua kandidat berawalan “{query}” sudah ditandai terpakai.` lalu `Tampilkan kata terpakai atau reset tanda untuk melihat kandidat lagi.` |
| Kata ditandai | `{kata} ditandai terpakai.` |
| Tanda dibatalkan | `{kata} kembali tersedia.` |
| Reset tanda | `{n} tanda dihapus. Semua kata tersedia lagi.` |

Jangan tampilkan nama pustaka, debugging, atau proses kurasi pada alur pencarian. Tentang data menampilkan sumber yang benar-benar dipakai dan atribusi yang wajib, bukan rencana sumber seolah sudah terintegrasi.

## 7. GSAP, Motion, dan Lenis

Konten visible pada CSS awal. Teks dan hasil terbaru masuk DOM sebelum transisi berjalan. Tidak ada opacity 0 bawaan, timer penundaan hasil, atau kontrol yang menunggu animasi selesai.

| Pemicu | Pemilik | Gerakan | Target durasi | Tujuan |
| --- | --- | --- | --- | --- |
| Berganti dari status ke hasil | GSAP, wrapper hasil | TranslateY 2 px ke 0; opacity tetap 1 | 160 ms | Mengisyaratkan pergantian keadaan |
| Tambah hasil | GSAP, maksimal 6 baris baru | TranslateY 4 px ke 0; tanpa stagger/opacity 0 | 180 ms | Memperjelas tambahan tanpa menunda sisanya |
| Tekan tombol aksi | Motion, tombol | Scale 1 ke 0,98, lalu kembali | 100 ms per fase | Respons tekan tanpa pergeseran layout |
| Tandai/batalkan/reset kata | GSAP, wrapper hasil; Motion, tombol | Transisi hasil singkat; umpan balik tekan | 160 ms; mark diproses segera | Konfirmasi visual tanpa menunda perubahan daftar |
| Navigasi Tentang data/kembali | Lenis, scroll dokumen | Ke anchor yang memang tersedia | Maksimal 400 ms untuk anchor | Menjaga orientasi antarbagiannya |
| Wheel desktop | Lenis | Smoothing ringan | Awal tuning lerp 0,18 | Memperhalus penelusuran dokumen |
| Mengetik/fokus/validasi | Logika inti dan CSS | Pergantian segera | 0 ms; hover warna boleh 150 ms | Respons pencarian tetap langsung |

Durasi adalah target desain, belum hasil ukur implementasi. Gunakan ease-out, tanpa bounce atau overshoot. Query valid ke query valid tidak mengulang animasi seluruh daftar. Hapus dan penambahan hasil diproses segera pada event aksi.

### Kepemilikan properti dan lifecycle

- GSAP hanya menulis transform wrapper hasil/baris baru; Motion hanya scale tombol; Lenis hanya scroll. CSS transition tidak boleh bersaing pada properti yang sama.
- Scope GSAP harus dapat dibersihkan. gsap.matchMedia dapat mengelola perubahan kondisi media; reduced motion tetap kebijakan eksplisit implementasi. [Dokumentasi GSAP](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/)
- Gunakan API Motion JavaScript untuk DOM. Hentikan kontrol animasi dan lepas listener saat elemen dibuang. [Motion animate](https://motion.dev/docs/animate)
- Aktifkan Lenis hanya bila motion diizinkan dan perangkat sesuai, misalnya pointer fine dengan hover. Ponsel memakai scroll native. Set opsi anchor secara eksplisit sesuai versi yang dipin dan pasang stylesheet versinya. [Dokumentasi Lenis](https://github.com/darkroomengineering/lenis)
- Penggerak frame Lenis adalah autoRaf milik Lenis. Jangan sekaligus memanggil lenis.raf dari GSAP ticker atau loop lain. Pengukuran tinggi dokumen mengikuti penambahan hasil.
- Query berubah membatalkan tween lama dan memulihkan transform netral. Callback animasi lama tidak boleh menulis isi atau total hasil terbaru.
- Anchor mempertahankan hash dan tujuan semantik. Kembali ke pencarian dapat memulihkan fokus input setelah navigasi yang diminta. Keyboard scroll, Find, scrollbar, Back, dan wheel harus tetap dapat digunakan.
- Impor tiap pustaka ditangani terpisah setelah pencarian terpasang. Kegagalan animasi tidak menggagalkan data atau fungsi inti; tanpa Lenis anchor tetap native.

### Reduced motion

Saat prefers-reduced-motion bernilai reduce, hentikan tween transform, pulihkan nilai netral, hancurkan Lenis bila aktif, dan nonaktifkan smooth scroll CSS. Konten langsung terlihat. Preferensi yang berubah saat runtime diterapkan tanpa reload. Reduced motion tidak mengubah kecocokan atau urutan kata.

Tidak ada parallax, scroll pinning, infinite scroll, magnet tombol, scrubbing, atau loop dekoratif. Jangan menambahkan ScrollSmoother yang menduplikasi Lenis.

## 8. Aksesibilitas dan ketahanan

- lang=id, satu H1, heading berurutan, landmark semantik, label form terlihat.
- Satu live region polite mengumumkan ringkasan hasil setelah input tenang sekitar 300 ms. Hasil visual tetap segera diperbarui; jangan membacakan setiap kata atau query kedaluwarsa.
- Hubungkan validasi melalui aria-describedby dan aria-invalid; gunakan alert untuk kegagalan yang perlu tindakan. ARIA tidak boleh bertentangan dengan elemen native.
- Fokus keyboard terlihat pada kedua tema, tanpa focus trap atau perubahan urutan Tab demi layout.
- Teks/placeholder minimal 4,5:1; teks besar dan batas kontrol penting minimal 3:1 terhadap latar aktual.
- Periksa reflow 320 px dan zoom hingga 400% sesuai kondisi WCAG. Font input ponsel minimal 16 px. Semua aksi tersedia tanpa hover.
- Kata tetap dapat dipilih dan disalin menggunakan browser. Media baru kelak wajib punya ukuran intrinsik serta alternatif teks yang sesuai.

## 9. Gate rilis dan bukti

| Gate | Bukti implementasi yang diperlukan |
| --- | --- |
| Hard Gate antislop | State lengkap, keyboard, mobile, kontras, tema, fallback, serta isi tanpa klaim fiktif |
| Purpose-Gate | Alasan keputusan dan kontrak gerakan sesuai hasil render |
| Liveliness | Dials 1/1/2 tampak dalam perilaku; input pusat perhatian dan motif awalan terbaca |
| Craftsmanship | Setiap kontrol diklik dan akibatnya dicatat; tujuan navigasi nyata; error konsol diperiksa |
| Impeccable | Render desktop/ponsel ditinjau; temuan detector dinilai bersama pemeriksaan visual |
| Performa gerakan | Ketikan cepat tidak menumpuk tween; gagal impor, reduced motion, dan tinggi dokumen dinamis bekerja |

Bukti minimum: viewport 320/390/768/1440 px, kedua tema, seluruh state penting, serta klik/fokus tiap aksi. Catat batas alat; jangan menandai render sebagai lulus jika belum dilihat. Pemeriksaan tidak perlu diulang tanpa perubahan yang relevan.

## 10. Status saat revisi

UI telah dibangun dengan tema sistem/manual, validasi Unicode Latin dan panjang query, semua state data, penambahan hasil per 20 kata, serta GSAP 3.15.1, Motion 15.0.2, dan Lenis 1.3.30. Aset pustaka disimpan lokal dan checksum tercatat di vendor/manifest.json. Data kini dataset terkurasi 223.250 kata (dataset-4) dari Kaikki (dua ekstraksi), Shiberu, Wordnet Bahasa, wordfreq, OpenSubtitles via FrequencyWords, dan Sastrawi, dengan manifest dan provenance per kata.

Perhitungan kontras token telah dilakukan. Pemeriksaan DOM memverifikasi pencarian, validasi, urutan/paginasi, komposisi keyboard, retry, fokus, tema, pembatalan load lama, kegagalan pustaka, serta eksekusi ketiga pustaka dan reduced motion. Pemeriksaan preview juga memverifikasi fragmen serta aksi utamanya. Bukti JSON tersimpan di .impeccable/review/. Total skrip lokal terkompresi gzip sekitar 108 KiB. Ini bukan pengukuran p95 pada ponsel.

Render browser pada 320/390/768/1440 px, kedua tema, zoom 200%/400%, dan alur interaktif (pencarian, paginasi, Hapus, tema, keyboard, Enter, anchor, reduced motion, loading, kegagalan dataset dan Coba lagi, kegagalan tiap pustaka) kini diverifikasi di Chromium melalui server HTTP lokal; bukti di .impeccable/review/browser-checks.json dan evidence/screens/. Kontras terukur pada warna ter-render memenuhi WCAG AA di kedua tema. Pembaca layar nyata (NVDA/JAWS/VoiceOver) belum dijalankan; pohon aksesibilitas diperiksa secara struktur. Preview chat memakai kode UI dan pustaka yang sama, dengan data inline dan Lenis dinonaktifkan agar tidak mengambil alih scroll percakapan.

Fitur penanda kata terpakai ditambahkan: tombol per baris, checkbox sembunyikan/tampilkan, reset semua tanda, state semua-terpakai, persistensi `kata-used-v1` skema 1 di localStorage, serta pemindahan fokus dan pengumuman live region. Verifikasi DOM (9 cek) dan browser mencakup tandai `baca` saat `ba`, persistensi setelah pindah awalan dan muat ulang, tampil/sembunyi, batalkan, reset dengan query dan tema dipertahankan, state semua-terpakai, penyimpanan rusak/skema tak dikenal, fokus keyboard, kedua tema, dan 320/390/768/1440 px tanpa gulir horizontal. Tombol baru terukur minimal 44 px; kontras terukur 9,17:1 (terang) dan 12,78:1 (gelap) untuk tombol, serta 4,52:1 dan 8,21:1 untuk hitungan kata terpakai.

## 11. Pemeriksaan dokumen

Status berikut hanya untuk keluaran dokumentasi pada revisi ini. Gate implementasi pada bagian 9 tetap harus dijalankan setelah UI dibuat.

| Blok antislop | Status dokumentasi | Bukti |
| --- | --- | --- |
| Hard Gate | PASS untuk spesifikasi | Data demo diberi label, target dipisahkan dari hasil ukur, dan seluruh state serta aksesibilitas diwajibkan |
| Purpose-Gate | PASS untuk spesifikasi | Bagian 1 menjelaskan alasan visual; bagian 7 memasangkan setiap gerakan dengan pemicu dan tujuan |
| Liveliness | PASS untuk spesifikasi | Dials 1/1/2, pusat perhatian, dan motif awalan dinyatakan secara eksplisit |
| Craftsmanship dan konsistensi | PASS untuk spesifikasi | PRD dan desain memakai alfabet, 20 hasil per penambahan, pembagian pustaka yang sama, dan rujukan lokal yang tersedia |
