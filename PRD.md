# PRD: Pencarian Kata Bahasa Indonesia

Versi 2.0 | 11 Desember 2026 | Spesifikasi target MVP.

Dokumen ini menetapkan kebutuhan dan kriteria penerimaan. [design.md](design.md) menetapkan sistem visual dan gerakan. [PRODUCT.md](PRODUCT.md) menyimpan konteks produk. Revisi ini menambahkan GSAP, Motion untuk JavaScript, dan Lenis atas permintaan pengguna.

## 1. Masalah, pengguna, dan tujuan

Pemain teka-teki kata sering hanya mengetahui huruf pertama jawaban. Mereka membutuhkan kandidat kata bahasa Indonesia sejak satu huruf dimasukkan, kemudian mempersempitnya dengan menambahkan awalan.

Alur utama: buka halaman, ketik `b`, lihat kata berawalan `b`, ubah menjadi `ba`, lalu pindai kandidat. Satu huruf sudah cukup; tidak perlu menekan tombol kirim.

Tujuan produk:

- Menghasilkan kecocokan awalan yang benar dan urutan yang dapat diprediksi.
- Menggabungkan beberapa sumber melalui kurasi dan jejak asal yang dapat ditelusuri.
- Memberi respons langsung tanpa menunggu animasi.
- Dapat digunakan di ponsel, desktop, keyboard, kedua tema, dan reduced motion.

Nama kerja: Pencarian Kata. Asumsi konteks penggunaan: ponsel atau laptop di samping permainan, dengan pencahayaan beragam. Nama brand final belum ditetapkan.

## 2. Prinsip Impeccable dan antislop

Mode halaman adalah **Operate**: pengguna menyelesaikan pencarian. Input, kandidat kata, dan feedback lebih penting daripada ekspresi promosi.

Antislop diterapkan selama pengerjaan. Desain harus memiliki arah, alasan keputusan, dials ENERGY/RHYTHM/MOTION, isi yang jujur, kontrol fungsional, dan bukti pemeriksaan sebelum rilis. Detector bersih tidak otomatis membuktikan aksesibilitas atau interaksi benar.

## 3. Cakupan MVP

| Termasuk | Di luar MVP |
| --- | --- |
| Pencarian awalan mulai satu huruf | Pencarian tengah kata, fuzzy, anagram, wildcard (fallback memuat bagian kata dan pelipatan digraf hanya saat awalan kosong) |
| Hasil alfabetis, total, Hapus, penambahan hasil | Definisi, sinonim, halaman detail kata |
| Dataset lokal dari beberapa sumber terkurasi | API pencarian saat digunakan, backend, akun |
| Status awal, loading, invalid, hasil, kosong, gagal | Favorit, sinkronisasi, kontribusi publik |
| Penanda kata terpakai (sembunyikan/tampilkan, batalkan, reset) dengan penyimpanan lokal | Riwayat permainan, papan skor, sinkronisasi antar perangkat |
| Tema sistem dengan penggantian manual | Analitik query, iklan, dashboard |
| GSAP, Motion, Lenis dengan fallback | Parallax, scroll pinning, animasi dekoratif berulang |
| GitHub Pages | Filter panjang/kelas kata dan ranking frekuensi |

## 4. Kontrak pencarian

### Input

1. Produksi dimulai dengan input kosong. Nilai `b` pada pratinjau adalah demonstrasi berlabel.
2. Normalisasi Unicode NFC, trim spasi tepi, lalu lowercase locale Indonesia. Jangan menghapus aksen atau mengubah kata berimbuhan menjadi kata dasar.
3. Terima huruf Latin termasuk huruf beraksen dan tanda gabung yang menyertai huruf. Maksimum 64 code point setelah normalisasi.
4. Angka, emoji, tanda baca, spasi internal, atau nilai di atas batas menghasilkan pesan koreksi. Input asli tetap dapat diedit; karakter tidak dibuang diam-diam.
5. Tunggu compositionend untuk pencarian dari keyboard komposisi. Enter tidak melakukan reload.
6. Jika data belum siap, simpan query terbaru dan jalankan setelah pemuatan berhasil.

### Kecocokan dan hasil

- Cocokkan awal bentuk kata, bukan substring: `ba` cocok dengan `bahasa`, tidak dengan `membaca`.
- Pertahankan bentuk tampilan yang dikurasi; kapitalisasi tidak memengaruhi kecocokan.
- Urutan MVP alfabetis dengan pembanding locale Indonesia dan pemecah seri deterministik. Urutkan sekali saat data dimuat, bukan setiap ketikan.
- Frekuensi dan jumlah sumber dipakai untuk kurasi; tidak mengubah urutan alfabetis.
- Tampilkan total kecocokan, 20 kata pertama, lalu tombol `Tampilkan 20 kata lagi` bila masih ada hasil. Setiap aktivasi menambah paling banyak 20 kata.
- Query berubah mengembalikan batas tampilan ke 20 dan membatalkan pekerjaan tampilan lama. Hasil query lama tidak boleh menimpa query terbaru.
- Hapus mengosongkan input, mengembalikan keadaan awal, dan memulihkan fokus ke input.
- Perubahan query tidak otomatis menggulir halaman atau memindah fokus. Sorot awalan cocok dengan bobot dan warna. Baris kata bukan tombol, tetapi setiap baris memiliki tombol penanda kata terpakai.

Pencarian bertingkat saat awalan tidak menghasilkan apa pun:

1. Awalan persis selalu prioritas. Query yang punya hasil awalan tidak pernah berubah perilaku.
2. Bila awalan kosong, lipat digraf (`ng`, `ny` -> `n`; `kh` -> `k`; `sy` -> `s`; `ts` -> `t`) dan cari awalan terlipat. Berlaku hanya untuk query terlipat minimal dua huruf. Judul: `Kata mirip awalan “{query}”`.
3. Bila masih kosong, cocokkan kata yang memuat query di posisi mana pun. Judul: `Kata yang memuat “{query}”`.

Kedua fallback tidak mengubah urutan alfabetis dataset, dan penyorotan awalan hanya dilakukan pada kata yang benar-benar berawalan query.

Angka 20 adalah keputusan awal untuk membatasi DOM, bukan hasil riset pengguna. Tinjau kembali berdasarkan pemakaian nyata.

### Penanda kata terpakai

Fitur untuk pemain teka-teki: tandai kandidat yang sudah dipakai agar tidak dipertimbangkan lagi, lalu kembalikan semuanya saat permainan baru.

1. Setiap baris hasil memiliki tombol native `Tandai terpakai` dengan nama aksesibel yang menyebut kata (`Tandai {kata} sebagai terpakai`). Setelah ditekan, kata ditandai dan disembunyikan dari hasil secara default.
2. Kontrol `Sembunyikan kata terpakai` (checkbox native, aktif default) mengatur tampil/sembunyi. Saat dimatikan, kata terpakai tampil dengan tag `terpakai` dan coretan, plus tombol `Batalkan tanda`.
3. `Reset semua tanda` (di toolbar hasil dan di navbar selama ada tanda) menghapus seluruh tanda, termasuk kata di luar awalan saat ini. Query dan tema dipertahankan.
4. Penandaan hanya mengubah hasil yang terlihat dan status pemain; dataset sumber tidak berubah.
5. Tanda disimpan di penyimpanan lokal dengan kunci berversi (`kata-used-v1`, skema 1). Kunci kata memakai NFC dan lowercase Indonesia. Bila penyimpanan tidak tersedia atau rusak, fitur tetap bekerja selama sesi.
6. Jumlah kata terpakai ditampilkan dari data aktual. Hitungan hasil mengikuti mode tampil/sembunyi, dan daftar diisi kembali hingga batas tampil saat ini setelah kata disembunyikan.
7. Bila semua kandidat untuk awalan sudah terpakai, tampilkan state khusus dengan tombol `Tampilkan kata terpakai` dan `Reset semua tanda`.
8. Setelah baris hilang, fokus pindah ke tombol baris terdekat yang masih ada; bila tidak ada, ke input. Perubahan diumumkan melalui live region.
9. Reset hanya menyentuh penyimpanan penanda; preferensi tema tetap tersimpan.

## 5. State dan pemulihan

| State | Tampilan dan perilaku |
| --- | --- |
| Awal | Arahan mengetik, tanpa daftar dan tombol penambahan |
| Loading data | Teks memuat dan placeholder statis; input tetap dapat diisi |
| Input invalid | Pesan dekat input, aria-invalid; jangan menyajikan daftar lama sebagai hasil query sekarang |
| Hasil | Total aktual, daftar alfabetis, penambahan hasil bila perlu |
| Tanpa hasil | Jelaskan awalan belum ditemukan dalam dataset; sarankan mengurangi huruf atau memeriksa ejaan |
| Gagal data | Pesan kegagalan dan Coba lagi; pertahankan query |
| Semua kandidat terpakai | Jelaskan bahwa semua kandidat awalan ini sudah ditandai; sediakan Tampilkan kata terpakai dan Reset semua tanda |
| Pustaka animasi gagal | Pencarian tetap berfungsi dan scroll kembali native |
| JavaScript mati | Pesan bahwa pencarian memerlukan JavaScript; jangan tampilkan hasil demonstrasi seolah hasil pencarian |

Coba lagi harus memuat dan memvalidasi ulang berkas dataset, bukan hanya mengulang parsing berkas rusak yang sama. Status kegagalan animasi tidak disamakan dengan kegagalan data.

## 6. Sumber dan tata kelola data

Status implementasi UI: proyek memakai dataset terkurasi 152.190 kata dalam data/words.json, versi dataset-5, dibangun scripts/build-dataset.mjs dari snapshot Kaikki (dua ekstraksi), Shiberu, Wordnet Bahasa, wordfreq, OpenSubtitles via FrequencyWords, dan Leipzig Corpora Collection (checksum di data/manifest.json, provenance per kata di data/provenance.json). Kebijakan kurasi: setiap kata unik disimpan satu kali; kata yang sama dari beberapa sumber digabung dalam satu entri dengan daftar sumber dan jumlah dukungan; satu sumber sudah cukup. Bentuk berimbuhan Kaikki diterima bila tanpa tag error; bentuk form-of dan kata ragam diterima dengan label ragam; singkatan tanpa vokal atau berulang ditahan kecuali tercatat sebagai entri singkatan Kaikki. Dataset gabungan ini belum diverifikasi terhadap KBBI. Jumlah makna, jumlah baris sumber, dan jumlah kata unik adalah ukuran berbeda.

| Sumber | Fungsi | Ketentuan dan batas |
| --- | --- | --- |
| [Shiberu](https://shiberu.app/indonesian-frequency-list) | Sinyal kelaziman dari beberapa korpus | Penerbit menyatakan CC BY-SA 4.0; simpan README dan atribusi. Daftar yang dilematisasi tidak mencakup semua bentuk berimbuhan |
| [Kaikki / Wiktionary edisi Indonesia](https://kaikki.org/idwiktionary/) | Kandidat lema, bentuk kata, label bahasa/ragam | Mengikuti lisensi Wiktionary sebagaimana dijelaskan penerbit; periksa unduhan aktual dan simpan snapshot, atribusi, serta asal entri |
| [Wordnet Bahasa](https://wn-msa.sourceforge.net/eng/index.html) melalui OMW Indonesia | Pemeriksaan silang kosakata | [Indeks OMW](https://github.com/goodmami/wn/blob/main/wn/index.toml) mencatat MIT untuk paket Indonesia; periksa lisensi arsip aktual. Gunakan bagian Indonesia saja; keberadaan di Wordnet tidak menjamin ejaan benar |
| [Leipzig Corpora Collection](https://wortschatz.uni-leipzig.de/en/download/Indonesian) | Sinyal pemakaian kata pada teks Indonesia (berita, Wikipedia) | CC BY 4.0; atribusi wajib. Token butuh kemunculan minimal 2 dan tidak boleh kata Inggris teratas tanpa bukti Indonesia |
| [KBBI Daring](https://kbbi.kemendikdasmen.go.id/Beranda/Hukum) | Kandidat rujukan kebakuan setelah izin dipastikan | Isi dilindungi hak cipta; tidak diimpor sampai penggunaan yang direncanakan memiliki izin/lisensi sesuai |

Beberapa sumber memperluas bukti, tetapi tidak otomatis menjamin akurasi. Kaikki adalah ekstraksi Wiktionary, bukan sumber leksikal independen tambahan. Mirror dari basis yang sama dihitung sebagai satu keluarga sumber.

### Pipeline sebelum publikasi

1. Pilih snapshot tetap; catat URL, versi/commit, tanggal, checksum, lisensi, dan atribusi.
2. Ekstrak entri Indonesia; pisahkan Melayu, bahasa lain, artefak ekstraksi, dan entri meragukan ke antrean tinjau.
3. Normalisasi NFC dan kapitalisasi untuk deduplikasi. Pertahankan ejaan asli, bentuk tampilan, serta sumber tiap entri. Jangan melebur variasi aksen secara otomatis.
4. Gabungkan dukungan keluarga sumber. Simpan provenance; jangan menyebut jumlah dukungan sebagai sertifikat kebakuan.
5. Terima kata tunggal dan bentuk berimbuhan yang benar-benar tercatat setelah kurasi. Bentuk ulang bertanda hubung boleh masuk bila tercatat dan disetujui, dan dapat ditemukan lewat awalan hurufnya. Frasa, nama diri, singkatan, typo, dan bahasa meragukan ditahan untuk peninjauan.
6. Entri satu sumber ditinjau, bukan langsung dibuang. Kata sah yang jarang dapat diterima dengan alasan tercatat. Jangan menghasilkan imbuhan secara otomatis.
7. Ekspor hanya entri disetujui. Tinjau selisih ketika snapshot diperbarui sebelum mengganti rilis publik.

Kandidat produk tidak menjamin diterima oleh semua permainan; tiap permainan dapat memakai aturan sendiri. Definisi sumber tidak disalin pada MVP.

| Target berkas | Isi |
| --- | --- |
| `data/words.json` | Versi skema/dataset, ID, bentuk kata disetujui, referensi sumber ringkas |
| `data/manifest.json` | Snapshot sumber, checksum, atribusi, transformasi, jumlah kata unik, lisensi keluaran |
| `data/provenance.json` | Asal entri, ID/URL sumber, label, status serta alasan kurasi |
| `data/ATTRIBUTION.md` | Pemberitahuan sumber dan lisensi distribusi |

Berkas words.json dan ATTRIBUTION.md sudah tersedia untuk demonstrasi; manifest serta provenance dataset gabungan tetap target berikutnya. Metadata lengkap tidak harus diunduh sebelum pencarian bisa dipakai. Teks atribusi yang diwajibkan juga dapat diakses dari halaman. Periksa kompatibilitas lisensi berdasarkan data aktual sebelum menentukan lisensi gabungan; lisensi kode pengolah tidak menggantikan lisensi datanya.

## 7. Stack dan kepemilikan animasi

HTML semantik, CSS, vanilla JavaScript modular, JSON lokal, dan GitHub Pages. Output aplikasi tetap berkas statis tanpa build wajib. Pengolahan dataset dilakukan terpisah sebelum publikasi.

Motion berarti **Motion untuk JavaScript**, paket `motion`, dengan API DOM, bukan komponen React. Penggunaan pada HTML biasa didukung dokumentasi resminya. [Panduan Motion](https://motion.dev/docs/quick-start)

| Pustaka | Tugas | Batas |
| --- | --- | --- |
| GSAP | Transisi pergantian status area hasil dan penambahan baris | Tidak mengatur input, fokus, tombol, atau scroll; tidak mengulang seluruh daftar setiap ketikan |
| Motion | Umpan balik tekan tombol Hapus, Coba lagi, dan penambahan hasil | Tidak menulis transform area hasil atau scroll; aksi diproses segera |
| Lenis | Navigasi anchor dan smoothing wheel ringan pada perangkat sesuai | Tidak mengambil alih sentuhan ponsel, pencarian, atau pemindahan fokus spontan |

Kunci versi saat implementasi; simpan aset distribusi lokal dan notice sesuai lisensi. Muat modul animasi setelah fungsi inti terpasang. Isolasi kegagalan impor: satu pustaka gagal tidak boleh mematikan pencarian. Detail durasi, lifecycle, serta reduced motion ada di design.md.

## 8. Persyaratan dan target kualitas

Semua angka berikut adalah target rilis, bukan hasil pengukuran yang sudah tercapai.

| ID | Persyaratan |
| --- | --- |
| FR-01 | Prefix satu huruf, normalisasi, validasi, dan komposisi keyboard sesuai bagian 4 |
| FR-02 | Urutan alfabetis, total aktual, 20 hasil per penambahan, tanpa duplikasi |
| FR-03 | Semua state bagian 5 dan pemulihan kegagalan berfungsi |
| FR-04 | Sumber aktual, versi, provenance, dan atribusi dapat ditelusuri |
| FR-05 | GSAP, Motion, Lenis mengikuti kepemilikan dan fallback yang ditentukan |
| FR-06 | Reduced motion dan perubahan preferensi saat runtime langsung dihormati |
| FR-07 | Tema awal mengikuti sistem; penggantian manual terang/gelap disimpan lokal bila tersedia |
| FR-08 | Penanda kata terpakai: tandai, sembunyikan/tampilkan, batalkan, reset, persistensi lokal berversi, state semua-terpakai, fokus pindah, live region |
| NFR-01 | Target waktu update hasil p95 <= 100 ms setelah input pada dataset siap; catat perangkat, browser, dan ukuran dataset saat mengukur |
| NFR-02 | Target skrip inti + animasi <= 200 KiB dan dataset pencarian awal <= 2 MiB terkompresi; pecah/tunda aset bila terlampaui |
| NFR-03 | Target WCAG 2.2 AA, reflow 320 px, keyboard, fokus, kontras, serta live region yang tenang |
| NFR-04 | Query tidak dikirim ke API atau analitik; tanpa akun dan penyimpanan query |
| NFR-05 | Aset memakai path relatif dan berfungsi pada subpath repository GitHub Pages |
| NFR-06 | Konten terlihat sebelum animasi siap; tanpa timer loading buatan atau preloader layar penuh |

## 9. Kriteria penerimaan

| ID | Skenario | Hasil yang diharapkan |
| --- | --- | --- |
| AC-01 | Buka produksi | Input kosong; tanpa hitungan dataset fiktif |
| AC-02 | Ketik `b`, lalu `ba` | Awalan benar; kandidat `ba` subset hasil `b` |
| AC-03 | Cari `BA` dan ` ba ` | Hasil sama dengan `ba` |
| AC-04 | Masukkan angka/emoji/query terlalu panjang | Pesan koreksi; input terjaga; tanpa crash |
| AC-05 | Klik Hapus | Kosong, state awal, fokus input |
| AC-06 | Ada lebih dari 20 hasil | Total benar; penambahan tanpa duplikasi/perubahan urutan; tombol hilang ketika habis |
| AC-07 | Awalan tanpa hasil | Daftar lama hilang; pesan tidak mengklaim kata pasti tidak ada dalam bahasa Indonesia |
| AC-08 | Ketik cepat atau selama loading | Hanya query terbaru dipakai |
| AC-09 | Dataset gagal, lalu Coba lagi | Permintaan ulang nyata dan query tetap |
| AC-10 | Pustaka animasi gagal satu per satu | Fungsi inti dan navigasi native tetap bekerja |
| AC-11 | Reduced motion sebelum/saat penggunaan | Transform berhenti dan netral; scroll native; konten terlihat |
| AC-12 | Keyboard dan pembaca layar | Fokus terlacak; ring terlihat; hanya ringkasan hasil diumumkan setelah input tenang |
| AC-13 | Kedua tema pada 320/390/768/1440 px | Teks, kontrol, dan state terbaca tanpa gulir horizontal halaman |
| AC-14 | Periksa rilis data | Entri publik disetujui, provenance ada, jumlah cocok dengan manifest |
| AC-15 | Buka URL GitHub Pages pada subpath | CSS, JS, dataset, dan anchor bekerja |
| AC-16 | Cari `ba`, tandai `baca` | Kata hilang, jumlah tersedia berkurang, daftar tetap 20 baris |
| AC-17 | Pindah awalan lalu kembali | Tanda tetap; muat ulang halaman juga mempertahankan tanda |
| AC-18 | Nonaktifkan penyembunyian, lalu Batalkan tanda | Kata tampil bertag `terpakai`, lalu kembali tersedia |
| AC-19 | Semua kandidat satu awalan ditandai, lalu Reset semua tanda | State semua-terpakai tampil; reset mempertahankan query dan tema |
| AC-20 | Penyimpanan lokal berisi data rusak | Fitur tetap bekerja selama sesi tanpa crash |

## 10. Tahapan dan bukti rilis

1. Validasi snapshot dan lisensi sumber, kebijakan kata, serta sampel kurasi.
2. Buat pipeline yang dapat dijalankan ulang, provenance, manifest, dan catatan perubahan.
3. Implementasikan pencarian dan semua state tanpa ketergantungan animasi.
4. Terapkan design.md, tema, layout responsif, serta aksesibilitas.
5. Tambahkan GSAP, Motion, Lenis dan fallback sesuai kontrak.
6. Jalankan AC-01 sampai AC-20; rekam viewport, state, klik, fokus, error konsol, waktu pencarian, ukuran berkas, dan batas pemeriksaan.
7. Tinjau hasil render dengan Impeccable dan Delivery Gate antislop; perbaiki temuan sebelum rilis.
8. Publikasikan GitHub Pages setelah data dan UI lolos; periksa URL live dan aset subpath.

Terbuka sebelum rilis: snapshot sumber aktual, lisensi gabungan, nama final, serta browser/perangkat pengukuran. Dokumen ini tidak menyatakan implementasi atau dataset sudah lulus.
