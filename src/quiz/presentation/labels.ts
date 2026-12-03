import type { SessionRequest } from "../application/session";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function sessionLabel(request: SessionRequest, packTitle?: string): string {
  if (packTitle) return packTitle;
  if (request.mode === "tryout") return "Tryout SKD";
  if (request.mode === "retry") return "Ulang Soal";
  if ("packId" in request) return "Latihan per materi";
  return request.selection === "mixed" ? "Latihan Campuran" : `Latihan ${request.selection}`;
}

export function formatSessionDate(timestamp: number): string {
  return dateFormat.format(timestamp);
}
