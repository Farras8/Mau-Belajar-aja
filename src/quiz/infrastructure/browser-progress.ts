import { z } from "zod";
import { emptyProgress, progressSchemaVersion, type ProgressLoad, type ProgressStore } from "../application/progress";
import { categories } from "../domain/question";

export const progressKey = "ruang-skd:progress";

const categoryValues = z.object({ TWK: z.int().nonnegative(), TIU: z.int().nonnegative(), TKP: z.int().nonnegative() });
const entry = z.object({ questionId: z.string(), optionIds: z.array(z.string()).min(1) });
const request = z.union([
  z.object({ mode: z.enum(["practice", "tryout"]), packId: z.string().min(1) }),
  z.object({ mode: z.literal("practice"), selection: z.union([z.enum(categories), z.literal("mixed")]) }).strict(),
  z.object({ mode: z.literal("retry") }),
  z.object({ mode: z.literal("tryout") }).strict(),
]);
const session = z.object({
  id: z.string().min(1),
  bankVersion: z.string(),
  ruleVersion: z.string(),
  request,
  packTitle: z.string().optional(),
  entries: z.array(entry).min(1),
  answers: z.record(z.string(), z.string().nullable()),
});
const result = session.extend({
  score: z.object({
    byCategory: categoryValues,
    maximumByCategory: categoryValues,
    total: z.int().nonnegative(),
    maximum: z.int().positive(),
  }),
  generalThresholds: z.object({ values: categoryValues, met: z.boolean() }).nullable(),
  finishedAtMs: z.int().nonnegative().max(8.64e15),
  reason: z.enum(["submitted", "expired"]),
});
const storedProgress = z.object({
  schemaVersion: z.literal(progressSchemaVersion),
  active: session.extend({
    position: z.int().nonnegative(),
    draftOptionId: z.string().nullable(),
    expiresAtMs: z.int().nonnegative().max(8.64e15).nullable(),
  }).nullable(),
  history: z.array(result),
  retryIds: z.array(z.string()),
});

export function decodeProgress(raw: string | null): ProgressLoad {
  if (raw === null) return { progress: emptyProgress() };

  try {
    const data: unknown = JSON.parse(raw);
    const parsed = storedProgress.safeParse(data);
    if (parsed.success) return { progress: parsed.data };
  } catch {
    return { progress: emptyProgress(), notice: "invalid-data" };
  }

  return { progress: emptyProgress(), notice: "invalid-data" };
}

export function createBrowserProgressStore(): ProgressStore {
  let lastRead: string | null | undefined;

  return {
    read() {
      try {
        lastRead = window.localStorage.getItem(progressKey);
        return decodeProgress(lastRead);
      } catch {
        return { progress: emptyProgress(), notice: "storage-unavailable" };
      }
    },
    write(progress) {
      try {
        const previous = window.localStorage.getItem(progressKey);
        if (lastRead !== undefined && lastRead !== previous) return "conflict";

        const saved = JSON.stringify(progress);
        window.localStorage.setItem(progressKey, saved);
        lastRead = saved;
        return "saved";
      } catch {
        return "unavailable";
      }
    },
    subscribe(onChange) {
      function handleStorage(event: StorageEvent) {
        if (event.key === progressKey || event.key === null) onChange();
      }

      window.addEventListener("storage", handleStorage);
      return () => window.removeEventListener("storage", handleStorage);
    },
  };
}
