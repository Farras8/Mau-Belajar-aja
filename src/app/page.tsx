import { redirect } from "next/navigation";
import { hasSession } from "../auth/session";
import { QuizEntry } from "./quiz-entry";
import { loadQuestionBank } from "../quiz/infrastructure/question-bank";

let bank: ReturnType<typeof loadQuestionBank> | undefined;

export default async function HomePage() {
  if (!await hasSession()) redirect("/login");

  bank ??= loadQuestionBank();
  return <QuizEntry bank={bank} />;
}
