import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { categories, difficulties, type Category, type Question, type QuestionBank } from "../domain/question";
import { skdRules } from "../domain/skd-rules";
import { tiuTopics, type TiuSubtopic } from "../domain/tiu-topics";
import objectiveTwk from "./data/twk.json";
import objectiveTiu from "./data/tiu.json";
import weightedTkp from "./data/tkp.json";
import additionalTryouts from "./data/tryouts.json";
import practicePacks from "./data/practice.json";
import categoryPracticePacks from "./data/category-practice.json";
import tiuRevision from "./data/tiu-revision.json";
import twkTkpRevision from "./data/twk-tkp-revision.json";
import tiuPractice from "./data/tiu-practice.json";
import tiuTryouts from "./data/tiu-tryouts.json";
import twkTkpTryouts from "./data/twk-tkp-tryouts.json";

const nonemptyText = z.string().trim().min(1);
const safeId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const tiuSubtopic = z.custom<TiuSubtopic>((value) => typeof value === "string" && Object.hasOwn(tiuTopics, value));
const figureSchema = z.object({
  src: z.string().regex(/^\/questions\/(?:[a-z0-9-]+\/)?[a-z0-9-]+\.png$/),
  alt: nonemptyText,
  width: z.int().positive().optional(),
  height: z.int().positive().optional(),
});
const option = z.object({ id: safeId, text: nonemptyText });
const details = {
  id: safeId,
  topic: nonemptyText,
  prompt: nonemptyText,
  explanation: nonemptyText,
  difficulty: z.enum(difficulties).optional(),
  reference: z.object({ title: nonemptyText, url: z.url({ protocol: /^https$/ }) }).optional(),
};
const objective = z.object({
  ...details,
  category: z.enum(["TWK", "TIU"]),
  options: z.array(option.extend({ figure: figureSchema.optional() })).length(5),
  correctOptionId: safeId,
  figure: figureSchema.optional(),
  subtopic: tiuSubtopic.optional(),
}).strict();
const weighted = z.object({
  ...details,
  category: z.literal("TKP"),
  options: z.array(option.extend({
    score: z.int().min(skdRules.minTkpOptionPoints).max(skdRules.maxPointsPerQuestion),
    explanation: nonemptyText,
  })).length(5),
}).strict();
const question = z.discriminatedUnion("category", [objective, weighted]);
const revisedTwkQuestion = objective.extend({ category: z.literal("TWK"), difficulty: z.enum(difficulties) });
const revisedTiuQuestion = objective.extend({
  category: z.literal("TIU"),
  subtopic: tiuSubtopic,
  difficulty: z.enum(difficulties),
});
const revisedTkpQuestion = weighted.extend({ difficulty: z.enum(difficulties) });
const twkTkpPackRevision = z.object({
  TWK: z.record(safeId, z.array(revisedTwkQuestion)),
  TKP: z.record(safeId, z.array(revisedTkpQuestion)),
});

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

type PackInput = z.infer<typeof packInput>;
const tiuSubtopics = Object.keys(tiuTopics) as TiuSubtopic[];

const topicPackTitles: Record<string, string> = {
  "twk-consensus": "Pilar Negara",
  "twk-language": "Bahasa Negara",
  "tkp-tech": "Teknologi Informasi dan Komunikasi",
};

function applyRevision(packs: PackInput[], category: Category, revision: Record<string, Question[]>): PackInput[] {
  const revisedPacks = packs.map((pack) => {
    const oldCount = pack.questions.filter((item) => item.category === category).length;
    const revised = revision[pack.id] ?? [];
    if (revised.length !== oldCount) throw new Error(`Wrong ${category} question count: ${pack.id}`);
    if (oldCount === 0) return pack;

    return { ...pack, questions: [...pack.questions.filter((item) => item.category !== category), ...revised] };
  });

  for (const id of Object.keys(revision)) {
    if (!packs.some((pack) => pack.id === id)) throw new Error(`Unknown pack in ${category} revision: ${id}`);
  }
  return revisedPacks;
}

function listPackIds(packs: PackInput[]) {
  return packs.map(({ questions, ...pack }) => ({
    ...pack,
    questionIds: questions.map((item) => item.id),
  }));
}

function isGroupedTiuPractice(pack: PackInput) {
  return pack.mode === "practice" && pack.category === "TIU" && !pack.combinedTopics;
}

function splitTiuPractice(packs: PackInput[], additions: Partial<Record<TiuSubtopic, Question[]>>): PackInput[] {
  const groupedQuestions = packs.filter(isGroupedTiuPractice).flatMap((pack) => pack.questions);
  const topicPacks = tiuSubtopics.map((subtopic) => {
    return {
      id: `tiu-${subtopic}`,
      title: tiuTopics[subtopic].title,
      mode: "practice" as const,
      category: "TIU" as const,
      questions: [
        ...groupedQuestions.filter((item) => item.category === "TIU" && item.subtopic === subtopic),
        ...(additions[subtopic] ?? []),
      ],
    };
  });
  return [...packs.filter((pack) => !isGroupedTiuPractice(pack)), ...topicPacks];
}

function validateTiuCoverage(pack: PackInput) {
  const used = new Set<TiuSubtopic>();
  for (const item of pack.questions) {
    if (item.category !== "TIU") continue;

    const topic = item.subtopic && tiuTopics[item.subtopic];
    const visual = topic && topic.group === "Penalaran Figural";
    if (!topic || !item.subtopic || item.topic !== topic.group ||
        (visual && !item.options.every((choice) => choice.figure)) ||
        (visual && !item.figure && item.subtopic !== "ketidaksamaan")) {
      throw new Error(`Invalid TIU material or visual choices: ${item.id}`);
    }
    used.add(item.subtopic);
  }

  const expected = pack.mode === "tryout" || (pack.category === "TIU" && pack.combinedTopics)
    ? tiuSubtopics
    : tiuSubtopics.filter((key) => pack.category === "TIU" && pack.title === tiuTopics[key].title);
  if ((pack.mode === "practice" && pack.category === "TIU" && expected.length === 0) ||
      (expected.length > 0 && (used.size !== expected.length || expected.some((key) => !used.has(key))))) {
    throw new Error(`Invalid TIU subtopic coverage: ${pack.id}`);
  }
}

function validateTopicCoverage(pack: PackInput, allPacks: PackInput[], category: "TWK" | "TKP") {
  const all = allPacks.flatMap((candidate) =>
    candidate.mode === "practice" && candidate.category === category && !candidate.combinedTopics
      ? [candidate.title] : [],
  );
  const used = new Set(pack.questions.filter((item) => item.category === category).map((item) => item.topic));
  if ([...used].some((topic) => !all.includes(topic)) ||
      (pack.mode === "tryout" && all.some((topic) => !used.has(topic))) ||
      (pack.mode === "practice" && pack.category === category && !pack.combinedTopics &&
        (used.size !== 1 || !used.has(pack.title)))) {
    throw new Error(`Invalid ${category} topic coverage: ${pack.id}`);
  }
}

export function validateQuestionBank(input: unknown, readFigureHash: (path: string) => string): QuestionBank {
  const bank = z.object({
    version: nonemptyText,
    packs: z.array(packInput),
    tiuRevision: z.record(safeId, z.array(revisedTiuQuestion)),
    tiuPractice: z.partialRecord(tiuSubtopic, z.array(revisedTiuQuestion)),
    tiuTryouts: z.record(safeId, z.array(revisedTiuQuestion)),
    twkTkpRevision: twkTkpPackRevision,
    twkTkpTryouts: twkTkpPackRevision,
  }).parse(input);
  const seenPacks = new Set<string>();
  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();
  const seenFigures = new Set<string>();
  const seenFigureSets = new Set<string>();
  const questions = [
    ...bank.packs.flatMap((pack) => pack.questions),
    ...Object.values(bank.tiuRevision).flat(),
    ...Object.values(bank.twkTkpRevision.TWK).flat(),
    ...Object.values(bank.twkTkpRevision.TKP).flat(),
    ...Object.values(bank.tiuPractice).flat(),
    ...Object.values(bank.tiuTryouts).flat(),
    ...Object.values(bank.twkTkpTryouts.TWK).flat(),
    ...Object.values(bank.twkTkpTryouts.TKP).flat(),
  ];
  const previous = applyRevision(bank.packs, "TIU", bank.tiuRevision);
  const withTwk = applyRevision(previous, "TWK", bank.twkTkpRevision.TWK);
  const current = applyRevision(withTwk, "TKP", bank.twkTkpRevision.TKP)
    .map((pack) => ({ ...pack, title: topicPackTitles[pack.id] ?? pack.title }));
  const previousPacks = splitTiuPractice(current, bank.tiuPractice);
  const practice = previousPacks.filter((pack) => pack.mode === "practice");
  const previousTryouts = applyRevision(previousPacks.filter((pack) => pack.mode === "tryout"), "TIU", bank.tiuTryouts);
  const revisedTwkTryouts = applyRevision(previousTryouts, "TWK", bank.twkTkpTryouts.TWK);
  const packs = [
    ...applyRevision(revisedTwkTryouts, "TKP", bank.twkTkpTryouts.TKP),
    ...practice,
  ];

  for (const pack of packs) {
    if (seenPacks.has(pack.id)) throw new Error(`Duplicate pack: ${pack.id}`);
    seenPacks.add(pack.id);
    validateTiuCoverage(pack);
    validateTopicCoverage(pack, packs, "TWK");
    validateTopicCoverage(pack, packs, "TKP");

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
      const topics: string[] = pack.category === "TIU" ? tiuSubtopics : packs.flatMap((candidate) =>
        candidate.mode === "practice" && candidate.category === pack.category && !candidate.combinedTopics
          ? [candidate.title]
          : [],
      );
      const material = (item: Question) => item.category === "TIU" ? item.subtopic ?? item.topic : item.topic;
      const questionsPerTopic = skdRules.practicePackLength / topics.length;
      const coversAllTopics = pack.category !== "mixed" && topics.length > 0 &&
        pack.questions.every((item) => topics.includes(material(item))) &&
        topics.every((topic) => {
          const count = pack.questions.filter((item) => material(item) === topic).length;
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
      if (!item.options.some((entry) => entry.score === skdRules.maxPointsPerQuestion) ||
          (item.difficulty && new Set(item.options.map((entry) => entry.score)).size !== item.options.length)) {
        throw new Error(`Invalid TKP weights in ${item.id}`);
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
      const choiceFigures = item.options.flatMap((choice) => choice.figure ? [readFigureHash(choice.figure.src)] : []);
      if (new Set(choiceFigures).size !== choiceFigures.length) throw new Error(`Duplicate visual option: ${item.id}`);
      if (!figure && choiceFigures.length === item.options.length) {
        const figureSet = choiceFigures.sort().join(" ");
        if (seenFigureSets.has(figureSet)) throw new Error(`Duplicate visual choice set: ${item.id}`);
        seenFigureSets.add(figureSet);
      }
    }
  }

  const original = listPackIds(bank.packs);
  return {
    version: bank.version,
    questions,
    packs: listPackIds(packs),
    legacyPacks: {
      "2026.1": original,
      "2026.2": original,
      "2026.3": original,
      "2026.4": listPackIds(previous),
      "2026.5": listPackIds(current),
      "2026.6": listPackIds(previousPacks),
      "2026.7": listPackIds([...previousTryouts, ...practice]),
    },
  };
}

export function loadQuestionBank(): QuestionBank {
  return validateQuestionBank({
    version: "2026.8",
    packs: [
      { id: "tryout-1", mode: "tryout", title: "Tryout 1", questions: [...objectiveTwk, ...objectiveTiu, ...weightedTkp] },
      ...additionalTryouts,
      ...practicePacks,
      ...categoryPracticePacks,
    ],
    tiuRevision,
    tiuPractice,
    tiuTryouts,
    twkTkpRevision,
    twkTkpTryouts,
  }, (path) => createHash("sha256")
    .update(readFileSync(join(process.cwd(), "public", path.slice(1))))
    .digest("hex"));
}
