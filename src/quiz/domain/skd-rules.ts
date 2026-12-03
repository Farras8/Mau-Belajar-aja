import type { CategoryValues } from "./question";

export const skdRules = {
  version: "CPNS-2026",
  maxPointsPerQuestion: 5,
  minTkpOptionPoints: 1,
  practicePackLength: 15,
  mixedPractice: { TWK: 5, TIU: 5, TKP: 5 },
  retryLength: 10,
  legacyPracticeLength: 10,
  legacyMixedPractice: { TWK: 3, TIU: 3, TKP: 4 },
  tryoutQuestions: { TWK: 30, TIU: 35, TKP: 45 },
  tryoutDurationMs: 100 * 60 * 1000,
  generalThresholds: { TWK: 65, TIU: 80, TKP: 166 },
} satisfies {
  version: string;
  maxPointsPerQuestion: number;
  minTkpOptionPoints: number;
  practicePackLength: number;
  mixedPractice: CategoryValues;
  retryLength: number;
  legacyPracticeLength: number;
  legacyMixedPractice: CategoryValues;
  tryoutQuestions: CategoryValues;
  tryoutDurationMs: number;
  generalThresholds: CategoryValues;
};
