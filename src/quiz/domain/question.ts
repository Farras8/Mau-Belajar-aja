import type { TiuSubtopic } from "./tiu-topics";

export const categories = ["TWK", "TIU", "TKP"] as const;
export const difficulties = ["Sedang", "Sulit"] as const;

export type Category = (typeof categories)[number];
export type CategoryValues = Record<Category, number>;

export type QuestionFigure = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

export type Option = {
  id: string;
  text: string;
  figure?: QuestionFigure;
};

export type WeightedOption = Option & {
  score: number;
  explanation: string;
};

type QuestionDetails = {
  id: string;
  topic: string;
  prompt: string;
  explanation: string;
  difficulty?: (typeof difficulties)[number];
  reference?: { title: string; url: string };
};

export type ObjectiveQuestion = QuestionDetails & {
  category: "TWK" | "TIU";
  options: Option[];
  correctOptionId: string;
  figure?: QuestionFigure;
  subtopic?: TiuSubtopic;
};

export type WeightedQuestion = QuestionDetails & {
  category: "TKP";
  options: WeightedOption[];
};

export type Question = ObjectiveQuestion | WeightedQuestion;

export type QuestionPack = {
  id: string;
  title: string;
  description?: string;
  questionIds: string[];
} & ({ mode: "tryout" } | { mode: "practice"; category: Category | "mixed"; combinedTopics?: true });

export type QuestionBank = {
  version: string;
  packs: QuestionPack[];
  legacyPacks: Record<string, QuestionPack[]>;
  questions: Question[];
};

export function supportsBankVersion(bank: QuestionBank, version: string): boolean {
  return version === bank.version || Object.hasOwn(bank.legacyPacks, version);
}
