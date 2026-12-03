import { categories, type CategoryValues, type Question } from "./question";
import { skdRules } from "./skd-rules";

export type ScoreBreakdown = {
  byCategory: CategoryValues;
  maximumByCategory: CategoryValues;
  total: number;
  maximum: number;
};

export function scoreAnswer(question: Question, optionId: string | null): number {
  if (optionId === null) return 0;

  if (question.category === "TKP") {
    return question.options.find((option) => option.id === optionId)?.score ?? 0;
  }

  return optionId === question.correctOptionId ? skdRules.maxPointsPerQuestion : 0;
}

export function calculateScore(
  answers: readonly { question: Question; optionId: string | null }[],
): ScoreBreakdown {
  const byCategory = { TWK: 0, TIU: 0, TKP: 0 };
  const maximumByCategory = { TWK: 0, TIU: 0, TKP: 0 };

  for (const { question, optionId } of answers) {
    byCategory[question.category] += scoreAnswer(question, optionId);
    maximumByCategory[question.category] += skdRules.maxPointsPerQuestion;
  }

  return {
    byCategory,
    maximumByCategory,
    total: categories.reduce((sum, category) => sum + byCategory[category], 0),
    maximum: categories.reduce((sum, category) => sum + maximumByCategory[category], 0),
  };
}

export function meetsGeneralThresholds(
  scores: CategoryValues,
  thresholds: CategoryValues = skdRules.generalThresholds,
): boolean {
  return categories.every((category) => scores[category] >= thresholds[category]);
}
