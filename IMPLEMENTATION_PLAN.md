# Rencana Implementasi Web Latihan CPNS

Web ini membantu pengguna berlatih SKD secara interaktif lewat sesi singkat, pembahasan per soal, dan simulasi berwaktu. Versi pertama ditujukan untuk penggunaan pribadi. Bank soal berasal dari berkas JSON dan progres tersimpan di browser.

Aturan teknis untuk mengerjakan rencana ini ada di [ENGINEERING_STANDARDS.md](./ENGINEERING_STANDARDS.md).

## 1. Alur pengguna

| Mode | Awal sesi | Selama sesi | Akhir sesi |
| --- | --- | --- | --- |
| **Latihan per materi** | Pilih kategori TWK, TIU, atau TKP, lalu pilih materi. Setiap paket berisi 15 soal. | Tampilkan satu soal per layar. Setelah jawaban dikunci, tampilkan skor dan pembahasan sebelum lanjut. Pengguna juga dapat melewati soal. | Tampilkan skor per bagian dan total, lalu tawarkan untuk mengulang soal yang perlu dilatih. |
| **Latihan gabungan** | Pilih salah satu dari dua paket berisi 5 TWK, 5 TIU, dan 5 TKP. | Gunakan alur pembahasan langsung. | Tampilkan skor tiap kategori dan total. |
| **Ulang Soal** | Ambil hingga 10 soal dari daftar yang perlu dilatih. | Gunakan alur pembahasan langsung. | Perbarui daftar berdasarkan hasil terbaru. |
| **Tryout SKD** | Pilih salah satu dari empat paket. Masing-masing berisi 30 TWK, 35 TIU, dan 45 TKP dengan batas 100 menit. | Pengguna bisa berpindah nomor, mengubah jawaban, dan melihat nomor yang masih kosong. Minta konfirmasi saat pengguna memilih selesai dan masih ada soal kosong. | Tutup sesi ketika dikirim atau waktu habis. Setelah itu, tampilkan skor, pembahasan, dan perbandingan ambang batas kebutuhan umum. |

Beranda menampilkan pilihan mode dan tombol untuk melanjutkan sesi aktif. Mulai sesi baru dari beranda memerlukan konfirmasi jika ada sesi yang akan diganti. Tampilan hasil menyediakan ringkasan dan akses ke pembahasan soal sesi tersebut.

Daftar ulang menerima soal TWK atau TIU yang salah atau dilewati serta soal TKP yang mendapat bobot di bawah 5. Keluarkan soal dari daftar setelah pengguna memperoleh skor maksimal untuk soal itu pada sesi berikutnya. Kondisi soal dievaluasi saat sesi diselesaikan.

## 2. Aturan skor

| Bagian | Poin per soal | Maksimum tryout penuh | Ambang batas kebutuhan umum 2026 |
| --- | --- | ---: | ---: |
| TWK | Benar 5. Salah atau kosong 0. | 150 | 65 |
| TIU | Benar 5. Salah atau kosong 0. | 175 | 80 |
| TKP | Bobot opsi terpilih 1–5. Kosong 0. | 225 | 166 |
| Total | Jumlahkan skor ketiga bagian. | 550 | Dinilai per bagian. |

- Hitung skor dari ID opsi terpilih agar pengacakan urutan opsi tidak memengaruhi hasil. TWK dan TIU memakai ID jawaban benar. TKP memakai bobot yang tercatat pada masing-masing opsi.
- Untuk sesi pendek, hitung maksimum dari jumlah soal yang dimasukkan ke sesi, termasuk soal yang dilewati. Lima soal TIU dengan empat jawaban benar menghasilkan **20/25**. Bagian yang tidak memiliki soal boleh disembunyikan dari ringkasan.
- Tampilkan perbandingan ambang batas hanya untuk tryout penuh. Beri status **Memenuhi ambang batas kebutuhan umum** jika ketiga batas tercapai. Kelanjutan ke SKB juga mempertimbangkan peringkat dan kuota jabatan.
- Simpan skor yang sudah dihitung beserta versi aturan penilaiannya. Perubahan bank soal atau aturan di kemudian hari tidak mengubah riwayat yang telah diselesaikan.

Acuan format dan bobot ada di bagian F Lampiran I. Ambang batas ada di Lampiran II. [KepmenPANRB Nomor 674 Tahun 2026](https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf#page=18)

## 3. Tahapan pengerjaan

### Tahap 1 — Fondasi dan bank soal

- Buat proyek Next.js di folder ini dan siapkan struktur modul sesuai standar teknis.
- Tetapkan bentuk data soal dengan ID stabil, kategori, topik, pertanyaan, opsi ber-ID, aturan penilaian, dan pembahasan. Dukung gambar lokal untuk soal figural TIU.
- Susun soal latihan orisinal. Tinjau kunci, bobot TKP, dan pembahasan sebelum memakainya. Pembahasan TKP menjelaskan perbedaan kualitas respons antaropsi.
- Susun bank berisi 680 soal. Gunakan 440 untuk empat tryout, 210 untuk 14 paket per materi, dan 30 untuk dua paket gabungan. Setiap soal baru memiliki satu paket asal. Mode Ulang Soal mengambil soal yang sudah dikerjakan.

### Tahap 2 — Latihan, hasil, dan daftar ulang

- Gunakan pertanyaan dari paket yang dipilih. Acak urutan soal dan opsi saat sesi dibuat. Pertahankan urutan itu selama pengerjaan.
- Buat fungsi penilaian yang dipakai bersama oleh umpan balik per soal, ringkasan hasil, dan penentuan soal untuk diulang.
- Bangun alur memilih jawaban, mengunci jawaban, melihat pembahasan, dan melanjutkan ke soal berikutnya. Cegah opsi berubah setelah jawaban latihan dikunci.
- Hubungkan hasil dengan mode Ulang Soal. Pengguna bisa mulai lagi dari ringkasan hasil atau dari beranda.

### Tahap 3 — Penyimpanan dan pemulihan sesi

- Simpan sesi aktif, urutan soal dan opsi, jawaban, posisi soal, riwayat skor, serta daftar ulang di `localStorage`. Simpan perubahan jawaban dan posisi setelah perubahan diterima.
- Saat halaman dimuat ulang, validasi data dan kompatibilitas versi bank sebelum menawarkan untuk melanjutkan. Pertahankan sesi dan pembahasan lama jika ID, isi soal, dan aturan skornya masih tersedia. Tampilkan pesan untuk sesi yang memakai versi yang tidak kompatibel dan simpan ringkasan hasil lama.
- Saat sesi selesai, perbarui riwayat, daftar ulang, dan sesi aktif dalam satu penyimpanan. Riwayat memakai ID sesi agar penyelesaian yang dipicu lebih dari sekali tetap menghasilkan satu entri.
- Jika browser gagal menyimpan progres, biarkan sesi berjalan di memori dan beri tahu pengguna bahwa progres sesi itu bisa hilang setelah halaman ditutup atau dimuat ulang.

### Tahap 4 — Tryout SKD

- Gunakan fungsi pembuatan sesi dan penilaian yang sama, dengan komposisi dan aturan interaksi khusus tryout.
- Simpan waktu berakhir sebagai timestamp absolut. Tampilkan hitung mundur dari selisih waktu berakhir dan waktu saat ini. Cek batas saat membuka ulang sesi dan sebelum menerima perubahan jawaban.
- Saat waktu habis, kunci sesi dan nilai jawaban yang sudah diterima. Tampilkan pembahasan serta perbandingan ambang batas setelah sesi dikunci.

### Tahap 5 — Build dan pengecekan manual

- Jalankan `npm run build` untuk memeriksa kompilasi Next.js, tipe, dan validasi bank soal.
- Pengguna memeriksa alur secara manual di browser. Skenario utama mencakup jawaban benar, salah, dan kosong, bobot TKP, skor per bagian, pemulihan sesi setelah refresh, pembaruan daftar ulang, dan tryout yang waktunya habis.

## Batas versi pertama

Simulasi memakai durasi standar 100 menit dan ambang batas kebutuhan umum CPNS 2026. SKB, aturan jalur khusus, akun, sinkronisasi perangkat, database, panel admin, dan leaderboard merupakan perluasan terpisah. Progres versi pertama mengikuti browser yang dipakai.
