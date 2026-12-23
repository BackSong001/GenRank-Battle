"use client";

import { ExternalLink, MapPin, Search, Video } from "lucide-react";
import {
  analyzeBattleInsights,
  getGenRankQuestionUrl,
} from "@/lib/battle-builder";
import type { AiFaction, LanguageCode } from "@/lib/genrank-types";
import { CountUpNumber, handleSpotlightMove } from "./MotionPrimitives";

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
  const leadCandidate = insights.consensusTop1?.name ?? factions[0].topAnswer;

  return (
    <section
      data-testid="data-insights-card"
      onPointerMove={handleSpotlightMove}
      className="ux-spotlight mx-auto flex w-full max-w-4xl flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex flex-col gap-2 text-left">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
            이번 주 참전 데이터 &amp; 결과 후 바로 실행
          </p>
          <h2 className="text-base font-black text-slate-900 sm:text-lg">
            &ldquo;{questionText}&rdquo; — 배틀 참전{" "}
            <CountUpNumber value={insights.totalModels} />개 AI 실측 근거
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
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-bold text-blue-700 hover:border-blue-300"
          >
            GenRank.com 원본 질문
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* 3 Concrete Facts from Live API Response */}
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Fact 1: Solo Hidden Picks */}
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
          <p className="text-xs font-bold text-slate-600">단독 히든픽 후보</p>
          <p className="text-xl font-black text-slate-900">
            <CountUpNumber value={insights.soloEntityCount} /> /{" "}
            <CountUpNumber value={insights.totalUniqueEntities} />개
          </p>
          <p className="text-xs leading-relaxed text-slate-600">
            전체 후보 {insights.totalUniqueEntities}개 중{" "}
            <strong>{insights.soloEntityCount}개</strong>는 단 1개 AI만 지목한 숨은 선택지입니다.
          </p>
        </div>

        {/* Fact 2: Citations & Uncited AIs */}
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
          <p className="text-xs font-bold text-slate-600">인용 출처 검증</p>
          <p className="text-xl font-black text-slate-900">
            총 <CountUpNumber value={insights.totalCitations} />건 인용
          </p>
          <p className="text-xs leading-relaxed text-slate-600">
            출처 링크 없이 답한 AI:{" "}
            <strong>
              <CountUpNumber value={insights.modelsWithoutCitations} />개
            </strong>
            {insights.topCitedDomains.length > 0 && (
              <>
                {" "}· 최다 출처:{" "}
                <strong>{insights.topCitedDomains[0].domain}</strong> (
                {insights.topCitedDomains[0].count}건)
              </>
            )}
          </p>
        </div>

        {/* Fact 3: 9:16 Shorts Export & Next-Week Rematch */}
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
          <p className="text-xs font-bold text-slate-600">숏폼 녹화 &amp; 주간 재대결</p>
          <p className="flex items-center gap-2 text-xl font-black text-slate-900">
            <Video className="h-5 w-5 text-blue-600" />
            9:16 WebM
          </p>
          <p className="text-xs leading-relaxed text-slate-600">
            배틀 중 <strong>9:16 세로 영상</strong>을 바로 저장하고, 종료 후 다음 주 새 측정 주 캘린더(.ics)를 등록할 수 있습니다.
          </p>
        </div>
      </div>

      {/* Concrete Solo Picks Evidence */}
      {insights.soloEntities.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 text-left">
          <p className="text-xs font-bold text-slate-700">
            단 1개 AI만 지목한 히든픽 (배틀에서 이변이 나오면 선택되는 후보):
          </p>
          <div className="flex flex-wrap gap-2">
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

      {/* Immediate Next-Step Action Links (Visible in First SSR HTML) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <p className="text-left text-xs font-bold text-slate-700">
          현재 선두 후보 <strong>&lsquo;{leadCandidate}&rsquo;</strong> 바로 확인:
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://search.naver.com/search.naver?query=${encodeURIComponent(leadCandidate)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ux-btn inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 hover:border-slate-300 hover:bg-slate-100"
          >
            <Search className="h-4 w-4 text-slate-600" />
            네이버 검색
          </a>
          <a
            href={`https://map.naver.com/p/search/${encodeURIComponent(leadCandidate)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ux-btn inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-800 hover:border-slate-300 hover:bg-slate-100"
          >
            <MapPin className="h-4 w-4 text-slate-600" />
            네이버 지도
          </a>
          <a
            href={`/q/${encodeURIComponent(slug)}?lang=${lang}`}
            className="ux-btn inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
          >
            질문 요약 &amp; 공유 페이지
          </a>
        </div>
      </div>
    </section>
  );
}
