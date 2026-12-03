import { supportsBankVersion, type QuestionBank } from "../domain/question";
import { skdRules } from "../domain/skd-rules";
import { matchesSessionComposition, type Session, type SessionResult } from "./session";

export const progressSchemaVersion = 1;

export type Progress = {
  schemaVersion: typeof progressSchemaVersion;
  active: Session | null;
  history: SessionResult[];
  retryIds: string[];
};

export type ProgressNotice = "invalid-data" | "outdated-session" | "storage-unavailable" | "updated-in-another-tab";

export type ProgressLoad = {
  progress: Progress;
  notice?: ProgressNotice;
};

export type ProgressStore = {
  read(): ProgressLoad;
  write(progress: Progress): "saved" | "unavailable" | "conflict";
  subscribe(onChange: () => void): () => void;
};

export function emptyProgress(): Progress {
  return { schemaVersion: progressSchemaVersion, active: null, history: [], retryIds: [] };
}

export function reconcileProgress(progress: Progress, bank: QuestionBank): ProgressLoad {
  const active = progress.active;
  const questionsById = new Map(bank.questions.map((question) => [question.id, question]));
  const retryIds = [...new Set(progress.retryIds.filter((id) => questionsById.has(id)))];
  const adjusted = retryIds.length === progress.retryIds.length ? progress : { ...progress, retryIds };

  if (!active) return { progress: adjusted };

  if (!supportsBankVersion(bank, active.bankVersion) || active.ruleVersion !== skdRules.version) {
    return { progress: { ...progress, active: null, retryIds }, notice: "outdated-session" };
  }

  const entriesById = new Map(active.entries.map((entry) => [entry.questionId, entry]));
  const validEntries = active.entries.every(({ questionId, optionIds }) => {
    const question = questionsById.get(questionId);
    return question && optionIds.length === question.options.length &&
      new Set(optionIds).size === optionIds.length &&
      optionIds.every((id) => question.options.some((option) => option.id === id));
  });
  const validAnswers = Object.entries(active.answers).every(([questionId, optionId]) => {
    const entry = entriesById.get(questionId);
    return entry && (optionId === null || entry.optionIds.includes(optionId));
  });
  const currentEntry = active.entries[active.position];
  const validDraft = active.draftOptionId === null || currentEntry?.optionIds.includes(active.draftOptionId);
  const validClock = (active.request.mode === "tryout") === (active.expiresAtMs !== null);
  const alreadyFinished = progress.history.some((result) => result.id === active.id);

  if (!currentEntry || entriesById.size !== active.entries.length || !validEntries ||
      !matchesSessionComposition(bank, active) ||
      !validAnswers || !validDraft || !validClock || alreadyFinished) {
    return { progress: { ...progress, active: null, retryIds }, notice: "invalid-data" };
  }

  return { progress: adjusted };
}
