import { ImageResponse } from "next/og";
import { analyzeBattleInsights } from "@/lib/battle-builder";
import { getBattleBySlug } from "@/lib/genrank";

export const runtime = "edge";
export const alt = "GenRank Battle 질문별 6개 AI 비교";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function QuestionOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let questionText = slug;
  let weekStart = "";
  let summaryLine = "6개 AI 개별 검색 결과 비교 및 스웜·탱크 배틀";

  try {
    const battle = await getBattleBySlug(slug, "ko");
    questionText = battle.question.text;
    weekStart = battle.question.weekStart;
    const insights = analyzeBattleInsights(battle.factions);
    summaryLine = `${insights.totalModels}개 AI 1위 ${insights.distinctTopAnswers}개로 분열 · 단독 추천 ${insights.soloEntityCount}개 · 인용 ${insights.totalCitations}건`;
  } catch {
    // Keep fallback text if upstream lookup fails
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F8FAFC",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          color: "#0F172A",
          borderTop: "12px solid #2563EB",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 26, fontWeight: 900 }}>GENRANK BATTLE</div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: "#1E293B",
              backgroundColor: "#E2E8F0",
              padding: "8px 18px",
              borderRadius: "999px",
            }}
          >
            {weekStart ? `측정 주: ${weekStart}` : "GenRank API v2"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: 54, fontWeight: 900, lineHeight: 1.2 }}>
            {questionText}
          </div>
          <div style={{ fontSize: 26, color: "#334155", fontWeight: 700 }}>
            {summaryLine}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #E2E8F0",
            paddingTop: "20px",
            fontSize: 22,
            color: "#475569",
            fontWeight: 700,
          }}
        >
          <span>genrank-battle.pages.dev/q/{slug}</span>
          <span>Source: GenRank.com</span>
        </div>
      </div>
    ),
    size
  );
}
