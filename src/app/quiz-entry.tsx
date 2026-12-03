"use client";

import { useMemo } from "react";
import type { QuestionBank } from "../quiz/domain/question";
import { createBrowserProgressStore } from "../quiz/infrastructure/browser-progress";
import { QuizApp } from "../quiz/presentation/quiz-app";
import { ThemeToggle } from "./theme-toggle";

export function QuizEntry({ bank }: { bank: QuestionBank }) {
  const store = useMemo(() => createBrowserProgressStore(), []);
  return <QuizApp bank={bank} store={store} themeControl={<ThemeToggle />} />;
}
