import { useEffect, useReducer, useRef } from "react";
import { type Progress, type ProgressLoad, type ProgressNotice, type ProgressStore } from "../application/progress";
import { initialQuizState, restoreQuizState, transitionQuiz, type QuizAction, type QuizState } from "../application/quiz-state";
import type { QuestionBank } from "../domain/question";

type ControllerEvent =
  | { type: "restore"; loaded: ProgressLoad; nowMs: number }
  | { type: "transition"; action: QuizAction; nowMs: number }
  | { type: "notice"; notice: ProgressNotice };

export function useQuiz(bank: QuestionBank, store: ProgressStore) {
  const [state, dispatch] = useReducer((current: QuizState | null, event: ControllerEvent) => {
    if (event.type === "restore") return restoreQuizState(event.loaded, bank, event.nowMs);
    if (!current) return current;
    if (event.type === "notice") return { ...current, notice: event.notice };
    return transitionQuiz(current, event.action, bank, event.nowMs);
  }, null);
  const lastStored = useRef<Progress | null>(null);

  useEffect(() => {
    function restore(external: boolean) {
      const loaded = store.read();
      lastStored.current = loaded.progress;
      dispatch({
        type: "restore",
        loaded: external && !loaded.notice ? { ...loaded, notice: "updated-in-another-tab" } : loaded,
        nowMs: Date.now(),
      });
    }

    restore(false);
    return store.subscribe(() => restore(true));
  }, [store]);

  useEffect(() => {
    if (!state || lastStored.current === state.progress) return;

    const outcome = store.write(state.progress);
    lastStored.current = state.progress;

    if (outcome === "unavailable") dispatch({ type: "notice", notice: "storage-unavailable" });
    if (outcome === "conflict") {
      const loaded = store.read();
      lastStored.current = loaded.progress;
      dispatch({
        type: "restore",
        loaded: { ...loaded, notice: loaded.notice ?? "updated-in-another-tab" },
        nowMs: Date.now(),
      });
    }
  }, [state, store]);

  const expiresAtMs = state?.progress.active?.expiresAtMs;

  useEffect(() => {
    if (expiresAtMs == null) return;

    function checkDeadline() {
      const nowMs = Date.now();
      if (expiresAtMs !== null && expiresAtMs !== undefined && nowMs >= expiresAtMs) {
        dispatch({ type: "transition", action: { type: "tick" }, nowMs });
      }
    }

    const timer = window.setInterval(checkDeadline, 250);
    window.addEventListener("focus", checkDeadline);
    document.addEventListener("visibilitychange", checkDeadline);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", checkDeadline);
      document.removeEventListener("visibilitychange", checkDeadline);
    };
  }, [expiresAtMs]);

  return {
    state: state ?? initialQuizState(),
    ready: state !== null,
    send(action: QuizAction) {
      dispatch({ type: "transition", action, nowMs: Date.now() });
    },
  };
}
