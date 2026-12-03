import type { SessionResult } from "../application/session";
import { getAnswerFeedback, getQuestionTopic, getResultSections } from "../application/feedback";
import type { Question } from "../domain/question";
import { formatSessionDate, sessionLabel } from "./labels";
import { AnswerReview, QuestionFigure } from "./question-card";

export function ResultView({ result, questions, canReview, canRetry, onRetry, onHome }: {
  result: SessionResult;
  questions: ReadonlyMap<string, Question>;
  canReview: boolean;
  canRetry: boolean;
  onRetry(): void;
  onHome(): void;
}) {
  const { score, generalThresholds } = result;
  const sections = getResultSections(result);

  return (
    <>
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">{sessionLabel(result.request, result.packTitle)}</p>
          <h1>Hasil sesi</h1>
          <p className="muted">{formatSessionDate(result.finishedAtMs)}{result.reason === "expired" && " · Waktu habis"}</p>
        </div>
      </div>
      <section className="result-summary" aria-label="Ringkasan skor">
        <div className="result-total">
          <span>Skor total</span>
          <div><strong>{score.total}</strong> <span>/ {score.maximum}</span></div>
        </div>
        <div className="result-sections">
          {sections.map(({ category, score, maximum, threshold }) => (
            <div className="result-section" key={category}>
              <div className="result-section-row">
                <strong>{category}</strong>
                <span>{score} / {maximum}</span>
              </div>
              <progress className="session-progress" aria-label={`Skor ${category}`}
                value={score} max={maximum} />
              {threshold !== undefined && (
                <p data-met={score >= threshold}>
                  {score >= threshold ? "Memenuhi" : "Belum memenuhi"} · Ambang {threshold}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
      {generalThresholds && (
        <div className="threshold-result" data-met={generalThresholds.met}>
          <strong>{generalThresholds.met ? "Memenuhi ambang batas kebutuhan umum" : "Belum memenuhi ambang batas kebutuhan umum"}</strong>
          <p>Perbandingan mengikuti aturan CPNS 2026. Kelanjutan ke SKB juga mempertimbangkan peringkat dan kuota jabatan.</p>
          <a href="https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf#page=23" target="_blank"
            rel="noreferrer">Lihat acuan resmi</a>
        </div>
      )}
      <div className="result-actions">
        <button className="button button-secondary" type="button" onClick={onHome}>Kembali ke beranda</button>
        {canRetry && <button className="button button-primary" type="button" onClick={onRetry}>Ulang soal yang perlu dilatih</button>}
      </div>
      <section className="home-section" aria-labelledby="review-title">
        <div className="section-heading"><h2 id="review-title">Pembahasan soal</h2></div>
        {canReview ? (
          <div className="details-list">
            {result.entries.map((entry, index) => {
              const question = questions.get(entry.questionId);
              if (!question) return null;
              const selected = result.answers[entry.questionId] ?? null;
              return (
                <details className="review-detail" key={entry.questionId}>
                  <summary>
                    <span>Soal {index + 1} <span className="muted">· {question.category} · {getQuestionTopic(question)}</span></span>
                    <strong>{getAnswerFeedback(question, entry, selected).score} poin</strong>
                  </summary>
                  <div className="review-detail-body">
                    <h3>{question.prompt}</h3>
                    <QuestionFigure question={question} />
                    <AnswerReview question={question} entry={entry} selected={selected} />
                  </div>
                </details>
              );
            })}
          </div>
        ) : <p className="empty-state">Bank soal atau aturan skor sesi ini sudah diperbarui. Ringkasan skor tetap tersedia.</p>}
      </section>
    </>
  );
}

export function HistoryView({ history, onOpen, onHome }: {
  history: SessionResult[];
  onOpen(id: string): void;
  onHome(): void;
}) {
  return (
    <>
      <div className="workspace-heading"><h1>Riwayat latihan</h1></div>
      {history.length === 0 ? (
        <div className="empty-state">
          <h2>Belum ada sesi selesai</h2>
          <p>Skor latihan dan tryout yang selesai akan muncul di sini.</p>
          <button className="button button-primary" type="button" onClick={onHome}>Pilih latihan</button>
        </div>
      ) : (
        <ul className="history-list">
          {history.map((item) => (
            <li key={item.id} className="history-item">
              <div><h2>{sessionLabel(item.request, item.packTitle)}</h2><p>{formatSessionDate(item.finishedAtMs)}</p></div>
              <strong>{item.score.total} / {item.score.maximum}</strong>
              <button className="button button-secondary" type="button" onClick={() => onOpen(item.id)}>Lihat hasil</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
