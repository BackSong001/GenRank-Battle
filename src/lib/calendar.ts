/**
 * Build an RFC 5545 .ics calendar string for next week's GenRank measurement rematch.
 * Pure function so it can be unit-tested in Vitest without DOM dependencies.
 */
export function buildWeeklyRematchIcs(params: {
  questionText: string;
  slug: string;
  weekStart: string;
  winnerAnswer?: string;
  lang?: string;
}): string {
  const { questionText, slug, weekStart, winnerAnswer, lang = "ko" } = params;

  // Compute next measurement date (weekStart + 7 days)
  const baseDate = /^\d{4}-\d{2}-\d{2}$/.test(weekStart)
    ? new Date(`${weekStart}T09:00:00Z`)
    : new Date();
  const nextDate = new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000);
  const y = nextDate.getUTCFullYear();
  const m = String(nextDate.getUTCMonth() + 1).padStart(2, "0");
  const d = String(nextDate.getUTCDate()).padStart(2, "0");
  const dtStart = `${y}${m}${d}T030000Z`; // 12:00 KST
  const dtEnd = `${y}${m}${d}T033000Z`;

  const now = new Date();
  const dtStamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const url = `https://genrank-battle.pages.dev/?q=${encodeURIComponent(slug)}&lang=${encodeURIComponent(lang)}`;
  const summary = `[GenRank Battle] 새 측정 주 재대결: ${questionText}`;
  const description = winnerAnswer
    ? `지난 주(${weekStart}) 승자 답안: ${winnerAnswer}\\n새 측정 주 결과로 다시 배틀하기: ${url}\\nSource: GenRank.com`
    : `새 측정 주 결과로 다시 배틀하기: ${url}\\nSource: GenRank.com`;

  const escapeIcs = (s: string) => s.replace(/([,;])/g, "\\$1");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GenRank Battle//Weekly Rematch//KO",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:genrank-battle-${slug}-${y}${m}${d}@genrank-battle.pages.dev`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcs(summary)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/**
 * Trigger a browser download of the .ics file for the user's calendar app.
 */
export function downloadWeeklyRematchIcs(params: {
  questionText: string;
  slug: string;
  weekStart: string;
  winnerAnswer?: string;
  lang?: string;
}): void {
  const ics = buildWeeklyRematchIcs(params);
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `genrank-rematch-${params.slug}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}
