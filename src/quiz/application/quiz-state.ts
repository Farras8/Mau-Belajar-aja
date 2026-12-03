import type { QuestionBank } from "../domain/question";
import { emptyProgress, reconcileProgress, type Progress, type ProgressLoad, type ProgressNotice } from "./progress";
import { createSession, createSessionRandom, finishSession, isExpired, isPracticeAnswerLocked, type Session, type SessionStartRequest } from "./session";

type QuizScreen = "home" | "session" | "result" | "history";

export type QuizState = {
  progress: Progress;
  screen: QuizScreen;
  resultId: string | null;
  notice?: ProgressNotice;
};

export type QuizAction =
  | { type: "home" | "history" | "resume" | "tick" | "lock" | "skip" | "next" | "submit" }
  | { type: "start"; request: SessionStartRequest; id: string; seed: number }
  | { type: "view-result"; resultId: string }
  | { type: "select"; optionId: string | null }
  | { type: "jump"; position: number };

export function initialQuizState(): QuizState {
  return { progress: emptyProgress(), screen: "home", resultId: null };
}

function updateSession(state: QuizState, active: Session): QuizState {
  return { ...state, progress: { ...state.progress, active } };
}

function completeActiveSession(
  state: QuizState,
  bank: QuestionBank,
  session: Session,
  nowMs: number,
): QuizState {
  const { result, retryIds } = finishSession(bank, session, state.progress.retryIds, nowMs);
  return {
    ...state,
    screen: "result",
    resultId: result.id,
    progress: {
      ...state.progress,
      active: null,
      retryIds,
      history: [result, ...state.progress.history.filter((item) => item.id !== result.id)],
    },
  };
}

export function restoreQuizState(loaded: ProgressLoad, bank: QuestionBank, nowMs: number): QuizState {
  const restored = reconcileProgress(loaded.progress, bank);
  const state = {
    ...initialQuizState(),
    ...restored,
    notice: restored.notice ?? loaded.notice,
  };
  return transitionQuiz(state, { type: "tick" }, bank, nowMs);
}

export function transitionQuiz(state: QuizState, action: QuizAction, bank: QuestionBank, nowMs: number): QuizState {
  const session = state.progress.active;
  if (session && isExpired(session, nowMs)) return completeActiveSession(state, bank, session, nowMs);

  switch (action.type) {
    case "home":
      return { ...state, screen: "home", resultId: null };
    case "history":
      return { ...state, screen: "history", resultId: null };
    case "view-result":
      return state.progress.history.some((item) => item.id === action.resultId)
        ? { ...state, screen: "result", resultId: action.resultId }
        : state;
    case "resume":
      return session ? { ...state, screen: "session", resultId: null } : state;
    case "start": {
      const active = createSession(bank, state.progress.retryIds, action.request, action.id, nowMs, createSessionRandom(action.seed));
      return active ? { ...updateSession(state, active), screen: "session", resultId: null } : state;
    }
  }

  if (!session || state.screen !== "session") return state;

  const entry = session.entries[session.position];
  const isTryout = session.request.mode === "tryout";
  const locked = isPracticeAnswerLocked(session);

  switch (action.type) {
    case "select":
      if (locked || (action.optionId !== null && !entry.optionIds.includes(action.optionId))) return state;
      return updateSession(state, isTryout
        ? { ...session, answers: { ...session.answers, [entry.questionId]: action.optionId } }
        : { ...session, draftOptionId: action.optionId });
    case "lock":
    case "skip":
      if (isTryout || locked || (action.type === "lock" && session.draftOptionId === null)) return state;
      return updateSession(state, {
        ...session,
        answers: { ...session.answers, [entry.questionId]: action.type === "skip" ? null : session.draftOptionId },
        draftOptionId: null,
      });
    case "jump":
      return isTryout && Number.isInteger(action.position) && session.entries[action.position]
        ? updateSession(state, { ...session, position: action.position })
        : state;
    case "next":
      if (!locked) return state;
      return session.position + 1 === session.entries.length
        ? completeActiveSession(state, bank, session, nowMs)
        : updateSession(state, { ...session, position: session.position + 1 });
    case "submit":
      return isTryout ? completeActiveSession(state, bank, session, nowMs) : state;
    default:
      return state;
  }
}
