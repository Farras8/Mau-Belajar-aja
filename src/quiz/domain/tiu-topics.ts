export const tiuTopics = {
  "perbandingan-kuantitatif": {
    group: "Kemampuan Numerik", label: "Perbandingan Kuantitatif", title: "Numerik Perbandingan Kuantitatif",
    description: "Bandingkan dua besaran atau nilai aljabar.", official: true,
  },
  berhitung: {
    group: "Kemampuan Numerik", label: "Berhitung", title: "Numerik Berhitung",
    description: "Kerjakan operasi pecahan, pangkat, dan bentuk aljabar.", official: true,
  },
  "soal-cerita": {
    group: "Kemampuan Numerik", label: "Soal Cerita", title: "Numerik Soal Cerita",
    description: "Ubah informasi dalam cerita menjadi perhitungan.", official: true,
  },
  "deret-angka": {
    group: "Kemampuan Numerik", label: "Deret Angka", title: "Numerik Deret Angka",
    description: "Temukan aturan yang menghubungkan suku dalam deret.", official: true,
  },
  "kecukupan-data": {
    group: "Kemampuan Numerik", label: "Kecukupan Data", title: "Numerik Kecukupan Data",
    description: "Nilai apakah informasi yang tersedia cukup untuk menjawab pertanyaan.", official: false,
  },
  analitis: {
    group: "Penalaran Verbal", label: "Penalaran Analitis", title: "Verbal Analitik",
    description: "Susun urutan, pilih anggota, atau bagi tugas sesuai batasan.", official: true,
  },
  silogisme: {
    group: "Penalaran Verbal", label: "Silogisme", title: "Verbal Silogisme",
    description: "Tentukan kesimpulan yang pasti mengikuti premis.", official: true,
  },
  induktif: {
    group: "Penalaran Verbal", label: "Penalaran Induktif", title: "Verbal Penalaran Induktif",
    description: "Tarik kesimpulan yang paling kuat berdasarkan bukti.", official: true,
  },
  "analogi-kata": {
    group: "Penalaran Verbal", label: "Analogi Kata", title: "Verbal Analogi",
    description: "Cari pasangan kata dengan hubungan makna yang sepadan.", official: false,
  },
  serial: {
    group: "Penalaran Figural", label: "Serial Gambar", title: "Figural Serial",
    description: "Lanjutkan urutan gambar dengan mengikuti pola perubahannya.", official: true,
  },
  matriks: {
    group: "Penalaran Figural", label: "Penalaran Matriks", title: "Figural Penalaran Matriks",
    description: "Lengkapi sel kosong dengan menerapkan aturan pada kisi gambar.", official: true,
  },
  "analogi-gambar": {
    group: "Penalaran Figural", label: "Analogi Gambar", title: "Figural Analogi",
    description: "Terapkan perubahan dari satu pasangan gambar ke pasangan lain.", official: true,
  },
  ketidaksamaan: {
    group: "Penalaran Figural", label: "Ketidaksamaan Gambar", title: "Figural Ketidaksamaan",
    description: "Temukan gambar yang melanggar aturan bersama.", official: false,
  },
} as const;

export type TiuSubtopic = keyof typeof tiuTopics;
