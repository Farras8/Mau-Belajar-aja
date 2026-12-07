import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { canReviewResult } from "../application/feedback";
import type { ProgressNotice, ProgressStore } from "../application/progress";
import type { SessionStartRequest } from "../application/session";
import type { QuestionBank } from "../domain/question";
import { QuizHome } from "./quiz-home";
import { HistoryView, ResultView } from "./result-view";
import { SessionView } from "./session-view";
import { useQuiz } from "./use-quiz";

const noticeText: Record<ProgressNotice, string> = {
  "invalid-data": "Sebagian data progres tidak bisa dibaca. Kamu bisa mulai sesi baru.",
  "outdated-session": "Bank soal atau aturan skor telah diperbarui. Mulai sesi baru untuk memakai versi terbaru.",
  "storage-unavailable": "Browser gagal menyimpan progres. Progres sesi ini bisa hilang jika halaman dimuat ulang.",
  "updated-in-another-tab": "Progres diperbarui dari tab lain. Kamu bisa melanjutkan sesi terbaru.",
};

type PendingAction =
  | { type: "start"; request: SessionStartRequest; sessionId: string }
  | { type: "submit"; sessionId: string; unanswered: number };

function ConfirmDialog({ pending, onCancel, onConfirm }: {
  pending: PendingAction;
  onCancel(): void;
  onConfirm(): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const replacing = pending.type === "start";

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog className="confirm-dialog" ref={dialog} aria-labelledby="confirm-title"
      aria-describedby="confirm-detail" onCancel={onCancel}>
      <h2 id="confirm-title">{replacing ? "Ganti sesi yang aktif?" : "Selesaikan tryout?"}</h2>
      <p id="confirm-detail">
        {replacing ? "Progres sesi yang belum selesai akan diganti dengan sesi baru." :
          `Masih ada ${pending.unanswered} soal kosong. Soal kosong bernilai 0.`}
      </p>
      <div className="form-actions">
        <button className="button button-secondary" type="button" onClick={onCancel}>Batal</button>
        <button className="button button-primary" type="button" onClick={onConfirm}>
          {replacing ? "Mulai sesi baru" : "Kirim jawaban"}
        </button>
      </div>
    </dialog>
  );
}

export function QuizApp({ bank, store, headerControls }: {
  bank: QuestionBank;
  store: ProgressStore;
  headerControls: ReactNode;
}) {
  const { state, ready, send } = useQuiz(bank, store);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const main = useRef<HTMLElement>(null);
  const previousScreen = useRef(state.screen);
  const questions = useMemo(() => new Map(bank.questions.map((question) => [question.id, question])), [bank]);
  const { active, history, retryIds } = state.progress;
  const result = history.find((item) => item.id === state.resultId);
  const dialog = pending && active?.id === pending.sessionId ? pending : null;

  useEffect(() => {
    if (previousScreen.current === state.screen) return;
    previousScreen.current = state.screen;
    if (state.screen !== "session") {
      window.scrollTo(0, 0);
      main.current?.focus();
    }
  }, [state.screen]);

  function start(request: SessionStartRequest) {
    const randomValues = crypto.getRandomValues(new Uint32Array(4));
    const id = Array.from(randomValues, (value) => value.toString(16).padStart(8, "0")).join("");
    send({ type: "start", request, id, seed: randomValues[0] });
  }

  function requestStart(request: SessionStartRequest) {
    if (active) setPending({ type: "start", request, sessionId: active.id });
    else start(request);
  }

  function requestSubmit() {
    if (!active) return;

    const unanswered = active.entries.filter(({ questionId }) => active.answers[questionId] == null).length;
    if (unanswered) setPending({ type: "submit", sessionId: active.id, unanswered });
    else send({ type: "submit" });
  }

  function confirm() {
    if (dialog?.type === "start") start(dialog.request);
    if (dialog?.type === "submit") send({ type: "submit" });
    setPending(null);
  }

  const currentView = {
    home: "Beranda",
    history: "Progres",
    session: "Sesi latihan",
    result: "Skor dan pembahasan",
  }[state.screen];

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <button className="brand" type="button" onClick={() => send({ type: "home" })}>
          <Image className="brand-mark" src="/ruang-skd-logo-sore.png" alt="" width={44} height={44}
            unoptimized loading="eager" />
          <span>Ruang SKD</span>
        </button>
        <nav className="site-nav" aria-label="Navigasi utama">
          <button className="nav-button" type="button" aria-current={state.screen === "home" ? "page" : undefined}
            onClick={() => send({ type: "home" })}><span aria-hidden="true">⌂</span> Beranda</button>
          <button className="nav-button" type="button" aria-current={state.screen === "history" ? "page" : undefined}
            disabled={!ready} onClick={() => send({ type: "history" })}><span aria-hidden="true">◷</span> Riwayat</button>
        </nav>
        <p className="sidebar-note">Latihan mandiri<br />Format SKD 2026</p>
      </aside>
      <main className="app-main" ref={main} tabIndex={-1}>
        <div className="content-top">
          <strong>{currentView}</strong>
          <div className="content-actions">
            {state.notice !== "storage-unavailable" && ready &&
              <span className="local-status"><i aria-hidden="true" /> Progres di browser ini</span>}
            {headerControls}
          </div>
        </div>
        {state.notice && <p className="alert" role="status">{noticeText[state.notice]}</p>}
        {state.screen === "home" && (
          <QuizHome bank={bank} progress={state.progress} ready={ready} onStart={requestStart}
            onResume={() => send({ type: "resume" })} />
        )}
        {state.screen === "session" && active &&
          <SessionView key={active.id} session={active} questions={questions} send={send} onSubmit={requestSubmit} />}
        {state.screen === "result" && result && (
          <ResultView result={result} questions={questions}
            canReview={canReviewResult(result, bank)}
            canRetry={retryIds.length > 0} onRetry={() => requestStart({ mode: "retry" })}
            onHome={() => send({ type: "home" })} />
        )}
        {state.screen === "history" && (
          <HistoryView history={history}
            onOpen={(resultId) => send({ type: "view-result", resultId })} onHome={() => send({ type: "home" })} />
        )}
      </main>
      {dialog && <ConfirmDialog pending={dialog} onCancel={() => setPending(null)} onConfirm={confirm} />}
    </div>
  );
}
