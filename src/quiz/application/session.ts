import { categories, type Category, type CategoryValues, type QuestionBank } from "../domain/question";
import { calculateScore, meetsGeneralThresholds, scoreAnswer, type ScoreBreakdown } from "../domain/scoring";
import { skdRules } from "../domain/skd-rules";

export type SessionStartRequest =
  | { mode: "practice" | "tryout"; packId: string }
  | { mode: "retry" };

export type SessionRequest = SessionStartRequest
  | { mode: "practice"; selection: Category | "mixed" }
  | { mode: "tryout" };

export type SessionEntry = {
  questionId: string;
  optionIds: string[];
};

export type Session = {
  id: string;
  bankVersion: string;
  ruleVersion: string;
  request: SessionRequest;
  packTitle?: string;
  entries: SessionEntry[];
  answers: Record<string, string | null>;
  position: number;
  draftOptionId: string | null;
  expiresAtMs: number | null;
};

export type SessionResult = {
  id: string;
  bankVersion: string;
  ruleVersion: string;
  request: SessionRequest;
  packTitle?: string;
  entries: SessionEntry[];
  answers: Record<string, string | null>;
  score: ScoreBreakdown;
  generalThresholds: { values: CategoryValues; met: boolean } | null;
  finishedAtMs: number;
  reason: "submitted" | "expired";
};

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }

  return shuffled;
}

export function createSessionRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 2 ** 32;
  };
}

export function matchesSessionComposition(bank: QuestionBank, session: Session): boolean {
  if (session.request.mode === "retry") {
    return session.entries.length > 0 && session.entries.length <= skdRules.retryLength;
  }

  const request = session.request;
  const sessionIds = new Set(session.entries.map((entry) => entry.questionId));
  const packs = session.bankVersion === bank.version ? bank.packs : bank.legacyPacks[session.bankVersion] ?? [];
  if ("packId" in request) {
    const pack = packs.find((item) => item.id === request.packId && item.mode === request.mode);
    return Boolean(pack && sessionIds.size === pack.questionIds.length &&
      pack.questionIds.every((id) => sessionIds.has(id)));
  }

  const original = packs.find((item) => item.id === "tryout-1");
  if (!original || !session.entries.every(({ questionId }) => original.questionIds.includes(questionId))) {
    return false;
  }

  if (request.mode === "tryout") return sessionIds.size === original.questionIds.length;
  return categories.every((category) => {
    const expected = request.selection === "mixed" ? skdRules.legacyMixedPractice[category] :
      request.selection === category ? skdRules.legacyPracticeLength : 0;
    return bank.questions.filter((question) => question.category === category && sessionIds.has(question.id)).length === expected;
  });
}

export function createSession(
  bank: QuestionBank,
  retryIds: readonly string[],
  request: SessionStartRequest,
  id: string,
  nowMs: number,
  random: () => number,
): Session | null {
  const pack = request.mode === "retry" ? undefined : bank.packs.find(
    (item) => item.id === request.packId && item.mode === request.mode,
  );
  if (!pack && request.mode !== "retry") return null;

  const questionIds = new Set(pack?.questionIds ?? retryIds);
  const questions = bank.questions.filter((question) => questionIds.has(question.id));
  if (questions.length === 0) return null;

  const orderedQuestions = request.mode === "tryout"
    ? categories.flatMap((category) => shuffle(questions.filter((question) => question.category === category), random))
    : shuffle(questions, random).slice(0, pack?.questionIds.length ?? skdRules.retryLength);

  return {
    id,
    bankVersion: bank.version,
    ruleVersion: skdRules.version,
    request,
    packTitle: pack?.title,
    entries: orderedQuestions.map((question) => ({
      questionId: question.id,
      optionIds: shuffle(question.options.map((option) => option.id), random),
    })),
    answers: {},
    position: 0,
    draftOptionId: null,
    expiresAtMs: request.mode === "tryout" ? nowMs + skdRules.tryoutDurationMs : null,
  };
}

export function isExpired(session: Session, nowMs: number): boolean {
  return session.expiresAtMs !== null && nowMs >= session.expiresAtMs;
}

export function isPracticeAnswerLocked(session: Session): boolean {
  return session.request.mode !== "tryout" && Object.hasOwn(
    session.answers,
    session.entries[session.position].questionId,
  );
}

export function finishSession(
  bank: QuestionBank,
  session: Session,
  previousRetryIds: readonly string[],
  nowMs: number,
): { result: SessionResult; retryIds: string[] } {
  const questionsById = new Map(bank.questions.map((question) => [question.id, question]));
  const answers = session.entries.map(({ questionId }) => {
    const question = questionsById.get(questionId);
    if (!question) throw new Error(`Unknown session question: ${questionId}`);
    return { question, optionId: session.answers[questionId] ?? null };
  });
  const score = calculateScore(answers);
  const retryIds = new Set(previousRetryIds);

  for (const { question, optionId } of answers) {
    if (scoreAnswer(question, optionId) < skdRules.maxPointsPerQuestion) {
      retryIds.add(question.id);
    } else {
      retryIds.delete(question.id);
    }
  }

  const expired = isExpired(session, nowMs);
  return {
    retryIds: [...retryIds],
    result: {
      id: session.id,
      bankVersion: session.bankVersion,
      ruleVersion: session.ruleVersion,
      request: session.request,
      packTitle: session.packTitle,
      entries: session.entries,
      answers: session.answers,
      score,
      generalThresholds: session.request.mode === "tryout"
        ? { values: skdRules.generalThresholds, met: meetsGeneralThresholds(score.byCategory) }
        : null,
      finishedAtMs: expired && session.expiresAtMs !== null ? session.expiresAtMs : nowMs,
      reason: expired ? "expired" : "submitted",
    },
  };
}
