export const tiuTopics = {
  "perbandingan-kuantitatif": {
    group: "Kemampuan Numerik", label: "Perbandingan Kuantitatif", title: "Numerik Perbandingan Kuantitatif",
  },
  berhitung: {
    group: "Kemampuan Numerik", label: "Berhitung", title: "Numerik Berhitung",
  },
  "soal-cerita": {
    group: "Kemampuan Numerik", label: "Soal Cerita", title: "Numerik Soal Cerita",
  },
  "deret-angka": {
    group: "Kemampuan Numerik", label: "Deret Angka", title: "Numerik Deret Angka",
  },
  "kecukupan-data": {
    group: "Kemampuan Numerik", label: "Kecukupan Data", title: "Numerik Kecukupan Data",
  },
  analitis: {
    group: "Penalaran Verbal", label: "Penalaran Analitis", title: "Verbal Analitik",
  },
  silogisme: {
    group: "Penalaran Verbal", label: "Silogisme", title: "Verbal Silogisme",
  },
  induktif: {
    group: "Penalaran Verbal", label: "Penalaran Induktif", title: "Verbal Penalaran Induktif",
  },
  "analogi-kata": {
    group: "Penalaran Verbal", label: "Analogi Kata", title: "Verbal Analogi",
  },
  serial: {
    group: "Penalaran Figural", label: "Serial Gambar", title: "Figural Serial",
  },
  matriks: {
    group: "Penalaran Figural", label: "Penalaran Matriks", title: "Figural Penalaran Matriks",
  },
  "analogi-gambar": {
    group: "Penalaran Figural", label: "Analogi Gambar", title: "Figural Analogi",
  },
  ketidaksamaan: {
    group: "Penalaran Figural", label: "Ketidaksamaan Gambar", title: "Figural Ketidaksamaan",
  },
} as const;

export type TiuSubtopic = keyof typeof tiuTopics;
