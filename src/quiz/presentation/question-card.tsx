import Image from "next/image";
import { getAnswerFeedback } from "../application/feedback";
import type { SessionEntry } from "../application/session";
import type { Question } from "../domain/question";

export function QuestionFigure({ question }: { question: Question }) {
  if (question.category === "TKP" || !question.figure) return null;

  return (
    <Image className="question-figure" src={question.figure.src} alt={question.figure.alt}
      width={800} height={300} unoptimized />
  );
}

type AnswerOptionsProps = {
  question: Question;
  entry: SessionEntry;
  selected: string | null;
  locked: boolean;
  onSelect(optionId: string): void;
};

export function AnswerOptions({ question, entry, selected, locked, onSelect }: AnswerOptionsProps) {
  return (
    <fieldset className="answer-options" disabled={locked}>
      <legend className="sr-only">Pilihan jawaban</legend>
      {entry.optionIds.map((optionId, index) => {
        const option = question.options.find((item) => item.id === optionId);
        if (!option) return null;
        return (
          <label className="answer-option" key={optionId}
            data-selected={selected === optionId} data-locked={locked}>
            <input className="sr-only" type="radio" name={question.id} value={optionId}
              checked={selected === optionId} onChange={() => onSelect(optionId)} />
            <span className="answer-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
            <span>{option.text}</span>
            {selected === optionId && <span className="answer-check" aria-hidden="true">✓</span>}
          </label>
        );
      })}
    </fieldset>
  );
}

export function AnswerReview({ question, entry, selected }: {
  question: Question;
  entry: SessionEntry;
  selected: string | null;
}) {
  const { score, maximum, correctText, selectedText, options } = getAnswerFeedback(question, entry, selected);
  const title = selected === null ? "Soal dilewati" : question.category === "TKP" ? "Bobot jawabanmu" :
    score === maximum ? "Jawaban benar" : "Jawaban kurang tepat";

  return (
    <div className="answer-review" data-perfect={score === maximum}>
      <div className="review-heading">
        <h3>{title}</h3>
        <strong>{score} / {maximum} poin</strong>
      </div>
      {selectedText && <p><strong>Jawabanmu</strong> {selectedText}</p>}
      {correctText && score !== maximum && <p><strong>Jawaban benar</strong> {correctText}</p>}
      <p>{question.explanation}</p>
      {question.category === "TKP" && (
        <ul className="weight-list" aria-label="Bobot tiap opsi">
          {options.map((option) => (
              <li key={option.id}>
                <span className="weight-score">{option.score} poin</span>
                <div>
                  <strong>{String.fromCharCode(65 + option.index)}. {option.text}</strong>
                  <p>{option.explanation}</p>
                </div>
              </li>
          ))}
        </ul>
      )}
    </div>
  );
}
