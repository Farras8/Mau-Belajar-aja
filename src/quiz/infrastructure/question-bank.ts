import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { categories, type QuestionBank } from "../domain/question";
import { skdRules } from "../domain/skd-rules";
import objectiveTwk from "./data/twk.json";
import objectiveTiu from "./data/tiu.json";
import weightedTkp from "./data/tkp.json";
import additionalTryouts from "./data/tryouts.json";
import practicePacks from "./data/practice.json";
import categoryPracticePacks from "./data/category-practice.json";

const nonemptyText = z.string().trim().min(1);
const safeId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const option = z.object({ id: safeId, text: nonemptyText });
const details = {
  id: safeId,
  topic: nonemptyText,
  prompt: nonemptyText,
  explanation: nonemptyText,
};
const question = z.discriminatedUnion("category", [
  z.object({
    ...details,
    category: z.enum(["TWK", "TIU"]),
    options: z.array(option).length(5),
    correctOptionId: safeId,
    figure: z.object({
      src: z.string().regex(/^\/questions\/[a-z0-9-]+\.png$/),
      alt: nonemptyText,
    }).optional(),
  }).strict(),
  z.object({
    ...details,
    category: z.literal("TKP"),
    options: z.array(option.extend({
      score: z.int().min(skdRules.minTkpOptionPoints).max(skdRules.maxPointsPerQuestion),
      explanation: nonemptyText,
    })).length(5),
  }).strict(),
]);

const packDetails = {
  id: safeId,
  title: nonemptyText,
  questions: z.array(question).min(1),
};
const packInput = z.discriminatedUnion("mode", [
  z.object({ ...packDetails, mode: z.literal("tryout") }),
  z.object({
    ...packDetails,
    mode: z.literal("practice"),
    category: z.union([z.enum(categories), z.literal("mixed")]),
    combinedTopics: z.literal(true).optional(),
  }),
]);

export function validateQuestionBank(input: unknown, readFigureHash: (path: string) => string): QuestionBank {
  const bank = z.object({
    version: nonemptyText,
    compatibleVersions: z.array(nonemptyText),
    packs: z.array(packInput),
  }).parse(input);
  const seenPacks = new Set<string>();
  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();
  const seenFigures = new Set<string>();
  const questions = bank.packs.flatMap((pack) => pack.questions);

  for (const pack of bank.packs) {
    if (seenPacks.has(pack.id)) throw new Error(`Duplicate pack: ${pack.id}`);
    seenPacks.add(pack.id);

    const expected = pack.mode === "tryout" ? skdRules.tryoutQuestions :
      pack.category === "mixed" ? skdRules.mixedPractice : null;
    const valid = expected
      ? categories.every((category) =>
          pack.questions.filter((item) => item.category === category).length === expected[category]
        )
      : pack.mode === "practice" && pack.questions.length === skdRules.practicePackLength &&
        pack.questions.every((item) => item.category === pack.category);
    if (!valid) throw new Error(`Invalid composition for pack: ${pack.id}`);

    if (pack.mode === "practice" && pack.combinedTopics) {
      const topics = bank.packs.flatMap((candidate) =>
        candidate.mode === "practice" && candidate.category === pack.category && !candidate.combinedTopics
          ? [candidate.title]
          : [],
      );
      const questionsPerTopic = skdRules.practicePackLength / topics.length;
      const coversAllTopics = pack.category !== "mixed" && topics.length > 0 &&
        pack.questions.every((item) => topics.includes(item.topic)) &&
        topics.every((topic) => {
          const count = pack.questions.filter((item) => item.topic === topic).length;
          return count > 0 && count >= Math.floor(questionsPerTopic) && count <= Math.ceil(questionsPerTopic);
        });
      if (!coversAllTopics) throw new Error(`Incomplete topic coverage in pack: ${pack.id}`);
    }
  }

  for (const item of questions) {
    const figure = item.category === "TKP" ? undefined : item.figure;
    const normalizedPrompt = item.prompt.normalize("NFKC").toLocaleLowerCase("id-ID")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const promptKey = figure ? `${normalizedPrompt} ${figure.src}` : normalizedPrompt;
    if (seenIds.has(item.id) || seenPrompts.has(promptKey)) {
      throw new Error(`Duplicate question: ${item.id}`);
    }
    seenIds.add(item.id);
    seenPrompts.add(promptKey);

    if (new Set(item.options.map((entry) => entry.id)).size !== item.options.length ||
        new Set(item.options.map((entry) => entry.text)).size !== item.options.length) {
      throw new Error(`Duplicate option in ${item.id}`);
    }

    if (item.category === "TKP") {
      if (!item.options.some((entry) => entry.score === skdRules.maxPointsPerQuestion)) {
        throw new Error(`Missing maximum weight in ${item.id}`);
      }
    } else {
      if (!item.options.some((entry) => entry.id === item.correctOptionId)) {
        throw new Error(`Unknown correct option in ${item.id}`);
      }
      if (figure) {
        const figureHash = readFigureHash(figure.src);
        if (seenFigures.has(figureHash)) throw new Error(`Duplicate figure: ${figure.src}`);
        seenFigures.add(figureHash);
      }
    }
  }

  return {
    version: bank.version,
    compatibleVersions: bank.compatibleVersions,
    questions,
    packs: bank.packs.map(({ questions: packQuestions, ...pack }) => ({
      ...pack,
      questionIds: packQuestions.map((item) => item.id),
    })),
  };
}

export function loadQuestionBank(): QuestionBank {
  return validateQuestionBank({
    version: "2026.3",
    compatibleVersions: ["2026.1", "2026.2"],
    packs: [
      { id: "tryout-1", mode: "tryout", title: "Tryout 1", questions: [...objectiveTwk, ...objectiveTiu, ...weightedTkp] },
      ...additionalTryouts,
      ...practicePacks,
      ...categoryPracticePacks,
    ],
  }, (path) => createHash("sha256")
    .update(readFileSync(join(process.cwd(), "public", path.slice(1))))
    .digest("hex"));
}
