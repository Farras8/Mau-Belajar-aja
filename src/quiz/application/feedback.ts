import { categories, supportsBankVersion, type Question, type QuestionBank } from "../domain/question";
import { scoreAnswer } from "../domain/scoring";
import { skdRules } from "../domain/skd-rules";
import { tiuTopics } from "../domain/tiu-topics";
import type { SessionEntry, SessionResult } from "./session";

export function getAnswerFeedback(question: Question, entry: SessionEntry, selected: string | null) {
  const score = scoreAnswer(question, selected);
  const maximum = skdRules.maxPointsPerQuestion;
  const correct = question.category === "TKP" ? undefined : question.options.find(
    (option) => option.id === question.correctOptionId,
  );
  const selectedText = question.options.find((option) => option.id === selected)?.text;
  const options = question.category === "TKP" ? entry.optionIds.flatMap((id, index) => {
    const option = question.options.find((item) => item.id === id);
    return option ? [{ ...option, index }] : [];
  }) : [];

  return { score, maximum, correctText: correct?.text, correctFigure: correct?.figure, selectedText, options };
}

export function getQuestionTopic(question: Question) {
  return question.category === "TIU" && question.subtopic ? tiuTopics[question.subtopic].label : question.topic;
}

export function getResultSections(result: SessionResult) {
  return categories.flatMap((category) => {
    const score = result.score.byCategory[category];
    const maximum = result.score.maximumByCategory[category];
    const threshold = result.generalThresholds?.values[category];
    return maximum > 0 ? [{ category, score, maximum, threshold }] : [];
  });
}

export function canReviewResult(result: SessionResult, bank: QuestionBank) {
  return supportsBankVersion(bank, result.bankVersion) && result.ruleVersion === skdRules.version;
}
