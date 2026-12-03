import { useEffect, useRef, useState } from "react";
import { getQuestionTopic } from "../application/feedback";
import type { QuizAction } from "../application/quiz-state";
import { isPracticeAnswerLocked, type Session } from "../application/session";
import type { Question } from "../domain/question";
import { sessionLabel } from "./labels";
import { AnswerOptions, AnswerReview, QuestionFigure } from "./question-card";

type SessionViewProps = {
  session: Session;
  questions: ReadonlyMap<string, Question>;
  send(action: QuizAction): void;
  onSubmit(): void;
};

function Countdown({ expiresAtMs }: { expiresAtMs: number }) {
  const [nowMs, setNowMs] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.ceil((expiresAtMs - nowMs) / 1000));
  const value = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="timer" data-near-end={seconds <= 300} role="timer" aria-label="Sisa waktu">
      <span aria-hidden="true">◷</span> <span>{value}</span>
    </div>
  );
}

export function SessionView({ session, questions, send, onSubmit }: SessionViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const reviewHeading = useRef<HTMLDivElement>(null);
  const isTryout = session.request.mode === "tryout";
  const locked = isPracticeAnswerLocked(session);
  const entry = session.entries[session.position];
  const question = questions.get(entry.questionId);
  const answered = Object.values(session.answers).filter((optionId) => optionId !== null).length;
  const committed = Object.keys(session.answers).length;

  useEffect(() => {
    heading.current?.focus();
  }, [session.position]);

  useEffect(() => {
    if (locked) reviewHeading.current?.focus();
  }, [locked]);

  if (!question) return null;

  const selected = isTryout || locked ? session.answers[entry.questionId] ?? null : session.draftOptionId;
  const lastQuestion = session.position + 1 === session.entries.length;

  return (
    <div className="session-view">
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">{sessionLabel(session.request, session.packTitle)}</p>
          <h1>Soal {session.position + 1} <span>dari {session.entries.length}</span></h1>
        </div>
        {session.expiresAtMs !== null && <Countdown expiresAtMs={session.expiresAtMs} />}
      </div>
      <progress className="session-progress" value={isTryout ? answered : committed}
        max={session.entries.length} aria-label="Progres sesi" />
      <div className={isTryout ? "session-grid" : "practice-grid"}>
        <section className="question-card" aria-labelledby="question-prompt">
          <div className="question-topic">
            <span>{question.category}</span>{getQuestionTopic(question)}
            {!isTryout && question.difficulty && <small>{question.difficulty}</small>}
          </div>
          <h2 id="question-prompt" ref={heading} tabIndex={-1}>{question.prompt}</h2>
          <QuestionFigure question={question} />
          <AnswerOptions question={question} entry={entry} selected={selected} locked={locked}
            onSelect={(optionId) => send({ type: "select", optionId })} />

          {locked && (
            <div ref={reviewHeading} tabIndex={-1} role="region" aria-label="Pembahasan soal">
              <AnswerReview question={question} entry={entry} selected={selected} />
            </div>
          )}

          {isTryout ? (
            <div className="form-actions">
              <button className="button button-secondary" type="button" disabled={session.position === 0}
                onClick={() => send({ type: "jump", position: session.position - 1 })}>Sebelumnya</button>
              <button className="button button-quiet" type="button" disabled={selected === null}
                onClick={() => send({ type: "select", optionId: null })}>Hapus jawaban</button>
              <button className="button button-primary" type="button"
                onClick={lastQuestion ? onSubmit : () => send({ type: "jump", position: session.position + 1 })}>
                {lastQuestion ? "Selesaikan tryout" : "Berikutnya"}
              </button>
            </div>
          ) : (
            <div className="form-actions practice-actions">
              {!locked && (
                <button className="button button-quiet" type="button" onClick={() => send({ type: "skip" })}>
                  Lewati soal
                </button>
              )}
              {locked ? (
                <button className="button button-primary" type="button" onClick={() => send({ type: "next" })}>
                  {lastQuestion ? "Lihat hasil" : "Soal berikutnya"}
                </button>
              ) : (
                <button className="button button-primary" type="button" disabled={selected === null}
                  onClick={() => send({ type: "lock" })}>Kunci jawaban</button>
              )}
            </div>
          )}
        </section>

        {isTryout && (
          <aside className="navigator" aria-label="Navigasi nomor soal">
            <div className="navigator-head">
              <h2>Nomor soal</h2>
              <p>{answered} terjawab · {session.entries.length - answered} kosong</p>
            </div>
            <div className="number-grid">
              {session.entries.map(({ questionId }, index) => {
                const filled = session.answers[questionId] != null;
                return (
                  <button key={questionId} className="number-button" type="button"
                    data-answered={filled} aria-current={index === session.position ? "step" : undefined}
                    aria-label={`Soal ${index + 1}, ${filled ? "terjawab" : "kosong"}`}
                    onClick={() => send({ type: "jump", position: index })}>{index + 1}</button>
                );
              })}
            </div>
            <button className="button button-secondary navigator-submit" type="button" onClick={onSubmit}>
              Selesaikan tryout
            </button>
          </aside>
        )}
      </div>
    </div>
  );
}
