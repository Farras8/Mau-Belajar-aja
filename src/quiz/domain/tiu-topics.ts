export const tiuTopics = {
  "perbandingan-kuantitatif": { group: "Kemampuan Numerik", label: "Perbandingan Kuantitatif", official: true },
  "berhitung": { group: "Kemampuan Numerik", label: "Berhitung", official: true },
  "soal-cerita": { group: "Kemampuan Numerik", label: "Soal Cerita", official: true },
  "deret-angka": { group: "Kemampuan Numerik", label: "Deret Angka", official: true },
  "kecukupan-data": { group: "Kemampuan Numerik", label: "Kecukupan Data", official: false },
  "analitis": { group: "Penalaran Verbal", label: "Penalaran Analitis", official: true },
  "silogisme": { group: "Penalaran Verbal", label: "Silogisme", official: true },
  "induktif": { group: "Penalaran Verbal", label: "Penalaran Induktif", official: true },
  "analogi-kata": { group: "Penalaran Verbal", label: "Analogi Kata", official: false },
  "serial": { group: "Penalaran Figural", label: "Serial Gambar", official: true },
  "matriks": { group: "Penalaran Figural", label: "Penalaran Matriks", official: true },
  "analogi-gambar": { group: "Penalaran Figural", label: "Analogi Gambar", official: true },
  "ketidaksamaan": { group: "Penalaran Figural", label: "Ketidaksamaan Gambar", official: false },
} as const;

export type TiuSubtopic = keyof typeof tiuTopics;
