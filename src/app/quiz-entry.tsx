"use client";

import { useMemo } from "react";
import type { QuestionBank } from "../quiz/domain/question";
import { createBrowserProgressStore } from "../quiz/infrastructure/browser-progress";
import { QuizApp } from "../quiz/presentation/quiz-app";
import { logout } from "./login/actions";
import { ThemeToggle } from "./theme-toggle";

export function QuizEntry({ bank }: { bank: QuestionBank }) {
  const store = useMemo(() => createBrowserProgressStore(), []);
  return (
    <QuizApp bank={bank} store={store} headerControls={(
      <>
        <ThemeToggle />
        <form action={logout}>
          <button className="button button-secondary" type="submit">Keluar</button>
        </form>
      </>
    )} />
  );
}
