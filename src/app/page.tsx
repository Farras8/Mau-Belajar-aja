import { QuizEntry } from "./quiz-entry";
import { loadQuestionBank } from "../quiz/infrastructure/question-bank";

export default function HomePage() {
  return <QuizEntry bank={loadQuestionBank()} />;
}
