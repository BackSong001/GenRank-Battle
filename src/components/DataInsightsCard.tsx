import { ExternalLink } from "lucide-react";
import {
  analyzeBattleInsights,
  getGenRankQuestionUrl,
} from "@/lib/battle-builder";
import type { AiFaction, LanguageCode } from "@/lib/genrank-types";

interface DataInsightsCardProps {
  questionText: string;
  slug: string;
  lang: LanguageCode;
  weekStart: string;
  factions: AiFaction[];
}

export function DataInsightsCard({
  questionText,
  slug,
  lang,
  weekStart,
  factions,
}: DataInsightsCardProps) {
  if (factions.length === 0) return null;
  const insights = analyzeBattleInsights(factions);
  const genrankUrl = getGenRankQuestionUrl(slug, lang);

  return (
    <section
      data-testid="data-insights-card"
      className="mx-auto flex w-full max-w-4xl flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
            GenRank 실측 데이터 분석
          </p>
          <h2 className="text-base font-black text-slate-900 sm:text-lg">
            &ldquo;{questionText}&rdquo; — {insights.totalModels}개 AI는 얼마나 다르게 답했나?
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            data-testid="insights-week-start"
            className="rounded-md bg-slate-100 px-2.5 py-1 font-bold text-slate-700"
          >
            {`측정 주: ${weekStart}`}
          </span>
          <a
            href={genrankUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-bold text-blue-700 hover:border-blue-300"
          >
            GenRank.com 원본
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* 3 Core Verifiable Facts */}
      <div className="grid gap-3 sm:grid-cols-3">
        {/* Fact 1: Top-1 Split */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-bold text-slate-600">1순위 답안 분열</p>
          <p className="mt-1 text-xl font-black text-slate-900">
            {insights.distinctTopAnswers === 1
              ? `${insights.totalModels}개 AI 만장일치`
              : `${insights.distinctTopAnswers}개 답안으로 갈림`}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            최다 합의율 <strong>{insights.consensusRatio}%</strong> ·{" "}
            {insights.topPickGroups
              .slice(0, 3)
              .map((g) => `${g.answer}(${g.count})`)
              .join(", ")}
          </p>
        </div>

        {/* Fact 2: Solo Picks */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-bold text-slate-600">단독 추천 (소수 의견)</p>
          <p className="mt-1 text-xl font-black text-slate-900">
            {insights.soloEntityCount} / {insights.totalUniqueEntities}개
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            전체 추천 후보 {insights.totalUniqueEntities}개 중{" "}
            <strong>{insights.soloEntityCount}개</strong>는 단 1개 AI만 언급했습니다. (전원 공통 추천{" "}
            <strong>{insights.sharedByAllCount}개</strong>)
          </p>
        </div>

        {/* Fact 3: Citations */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-bold text-slate-600">인용 출처 분포</p>
          <p className="mt-1 text-xl font-black text-slate-900">
            총 {insights.totalCitations}건 인용
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            출처 링크가 0건인 AI:{" "}
            <strong>{insights.modelsWithoutCitations}개</strong>
            {insights.topCitedDomains.length > 0 && (
              <>
                {" "}· 최다 출처:{" "}
                <strong>{insights.topCitedDomains[0].domain}</strong> (
                {insights.topCitedDomains[0].count}건)
              </>
            )}
          </p>
        </div>
      </div>

      {/* Concrete Solo Picks Evidence */}
      {insights.soloEntities.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
          <p className="text-xs font-bold text-slate-700">
            단 1개 AI만 추천한 후보 (합의 순위만 보면 놓치는 답안):
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {insights.soloEntities.map((s) => (
              <span
                key={`${s.modelShortName}-${s.name}`}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700"
              >
                {s.name}{" "}
                <span className="text-slate-500">
                  ({s.modelShortName} #{s.rank})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
