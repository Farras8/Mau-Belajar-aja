# Standar Teknis Web Latihan CPNS

Ruang lingkup fitur dan aturan penilaian mengikuti [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md).

## 1. Tech stack

| Bagian | Pilihan |
| --- | --- |
| Framework | Next.js App Router dan React |
| Bahasa | TypeScript dengan `strict` aktif |
| Styling | Tailwind CSS dan CSS global seperlunya untuk tema |
| State UI | State React. Gunakan `useReducer` untuk transisi sesi yang saling terkait. |
| Bank soal | JSON yang ikut dalam build. Simpan gambar figural di `public/questions/`. |
| Progres | `localStorage`, diakses melalui adapter penyimpanan |
| Build | Static export Next.js dengan `output: 'export'` |
| Tooling | Node.js LTS yang didukung dependensi, npm, dan ESLint |

Gunakan satu proyek Next.js. Halaman dapat dimuat dari hosting statis, sedangkan interaksi kuis dan penyimpanan progres berjalan di browser. Gunakan `package-lock.json` dan `npm ci` agar instalasi bisa direproduksi. [Instalasi Next.js](https://nextjs.org/docs/app/getting-started/installation) · [Static export Next.js](https://nextjs.org/docs/app/guides/static-exports)

## 2. Clean Architecture

Gunakan batas lapisan untuk menempatkan aturan SKD di luar komponen React dan browser. Mulai dengan satu modul kuis. Tambahkan abstraksi saat ada batas I/O yang konkret.

| Lokasi | Tanggung jawab | Dependensi internal yang diizinkan |
| --- | --- | --- |
| `src/quiz/domain/` | Tipe soal dan jawaban, penilaian, skor maksimum, dan aturan ambang batas | Domain sendiri |
| `src/quiz/application/` | Membuat sesi, mengatur perubahan jawaban, menyelesaikan sesi, memperbarui daftar ulang, dan mendefinisikan kontrak penyimpanan | Domain dan application |
| `src/quiz/infrastructure/` | Membaca dan memvalidasi bank soal, serta mengimplementasikan penyimpanan browser | Domain dan kontrak application |
| `src/quiz/presentation/` | Tampilan kuis, timer, event pengguna, hasil, dan state tampilan | Application dan tipe domain |
| `src/app/` | Rute, layout, serta lokasi untuk merangkai komponen dengan data dan adapter | Seluruh lapisan sesuai kebutuhan perakitan |

- Buat penilaian sebagai fungsi murni. Berikan data soal dan jawaban sebagai input. Berikan waktu saat ini dan sumber acak ke logika yang membutuhkannya.
- Letakkan pembacaan JSON dan validasi bank di lapisan infrastruktur. Halaman Next.js memuat bank soal saat build dan memberikan data yang dapat diserialisasi ke bagian interaktif.
- Gunakan Server Component sebagai default. Letakkan batas `'use client'` pada bagian kuis yang memakai event dan state. Rangkai adapter browser di titik masuk klien pada lapisan `app`, lalu berikan kontraknya ke komponen kuis. Baca `localStorage` setelah komponen klien aktif. [Server dan Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- Gunakan satu sumber aturan penilaian untuk seluruh mode. Komponen React memanggil fungsi aplikasi dan menampilkan hasilnya.

## 3. Kontrak data

- Gunakan `questionId` dan `optionId` yang stabil. Simpan jawaban sebagai pasangan ID soal dan ID opsi agar pembahasan serta skor tetap cocok ketika urutan berubah. Beri ID baru pada soal yang substansi atau kuncinya berubah.
- Modelkan soal dengan kategori sebagai pembeda tipe. Soal TWK dan TIU punya `correctOptionId`. Soal TKP punya `score` pada setiap opsi dan penjelasan untuk setiap respons.
- Validasi bank saat build. Periksa komposisi paket, ID dan naskah soal yang unik lintas paket, ID opsi yang unik dalam soal, keberadaan kunci yang sah, bobot TKP bilangan bulat 1–5 dengan setidaknya satu opsi berbobot 5, dan pembahasan wajib. Untuk soal figural, periksa teks alternatif serta keberadaan dan keunikan berkas gambar.
- Simpan perubahan progres sebagai satu dokumen di bawah satu kunci milik aplikasi. Simpan versi skema penyimpanan, versi bank untuk sesi aktif, dan versi aturan SKD pada riwayat. Tetapkan nilai bawaan yang aman untuk data kosong atau rusak.
- Simpan ringkasan hasil historis saat sesi selesai. Persentase atau skor lama ditampilkan dari data yang tersimpan. Untuk sesi yang sedang berjalan, hitung skor langsung dari jawaban setiap kali diperlukan.

## 4. Aturan penulisan kode

- **Tulis kode tanpa komentar.** Aturan ini berlaku untuk kode aplikasi, CSS, dan konfigurasi yang ditulis manual. Gunakan nama yang jelas dan pindahkan alasan keputusan ke Markdown. Pertahankan direktif yang diwajibkan pada berkas hasil generator, seperti `next-env.d.ts`.
- Gunakan bahasa Inggris untuk nama file, tipe, fungsi, dan variabel. Gunakan Bahasa Indonesia untuk label, pembahasan, pesan kesalahan, dan teks yang dilihat pengguna.
- Gunakan `PascalCase` untuk tipe dan komponen, `camelCase` untuk fungsi dan variabel, serta `kebab-case` untuk nama file. Beri fungsi nama yang menyatakan hasil atau tindakan, misalnya `calculateSectionScore` dan `finishSession`.
- Pertahankan pemeriksaan tipe pada batas input. Gunakan `unknown` untuk hasil parsing yang belum divalidasi dan hindari `any`, type assertion yang melewati validasi, serta penonaktifan lint lokal.
- Simpan aturan seperti jumlah soal, durasi, dan ambang batas dalam satu konfigurasi bernama dan berversi di domain. Gunakan unit yang eksplisit pada nama data waktu, misalnya `expiresAtMs`.
- Turunkan data tampilan dari state yang sudah ada. Gunakan ID sebagai key React dan simpan pilihan berdasarkan ID. Buat fungsi kecil ketika ada tanggung jawab yang jelas atau aturan yang memang dipakai ulang.
- Gunakan elemen HTML sesuai fungsi. Pilihan jawaban harus bisa dipakai dengan keyboard, status jawaban perlu label teks, dan diagram atau gambar soal harus punya teks alternatif yang sepadan dengan informasi pada gambar.

## 5. Pemeriksaan perubahan

Jalankan `npm run build` dari root proyek untuk memeriksa kompilasi Next.js, tipe, dan validasi bank soal. Pengguna memeriksa interaksi di browser secara manual sesuai rencana implementasi.
