export const categories = ["TWK", "TIU", "TKP"] as const;

export type Category = (typeof categories)[number];
export type CategoryValues = Record<Category, number>;

export type QuestionFigure = {
  src: string;
  alt: string;
};

export type Option = {
  id: string;
  text: string;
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
};

export type ObjectiveQuestion = QuestionDetails & {
  category: "TWK" | "TIU";
  options: Option[];
  correctOptionId: string;
  figure?: QuestionFigure;
};

export type WeightedQuestion = QuestionDetails & {
  category: "TKP";
  options: WeightedOption[];
};

export type Question = ObjectiveQuestion | WeightedQuestion;

export type QuestionPack = {
  id: string;
  title: string;
  questionIds: string[];
} & ({ mode: "tryout" } | { mode: "practice"; category: Category | "mixed"; combinedTopics?: true });

export type QuestionBank = {
  version: string;
  compatibleVersions: string[];
  packs: QuestionPack[];
  questions: Question[];
};

export function supportsBankVersion(bank: QuestionBank, version: string): boolean {
  return version === bank.version || bank.compatibleVersions.includes(version);
}
