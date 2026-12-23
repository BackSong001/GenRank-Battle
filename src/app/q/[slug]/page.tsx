import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin, Search, Swords } from "lucide-react";
import { BrandIcon } from "@/components/BrandIcon";
import { DataInsightsCard } from "@/components/DataInsightsCard";
import {
  buildAggregateRankings,
  getGenRankQuestionUrl,
} from "@/lib/battle-builder";
import { getBattleBySlug, isValidLanguage } from "@/lib/genrank";
import type { LanguageCode } from "@/lib/genrank-types";

export const runtime = "edge";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string; region?: string }>;
}

async function resolveData(params: PageProps["params"], searchParams: PageProps["searchParams"]) {
  const { slug } = await params;
  const sp = await searchParams;
  const lang: LanguageCode = isValidLanguage(sp.lang ?? null) ? (sp.lang as LanguageCode) : "ko";
  const region = sp.region?.trim() || undefined;
  return { slug, lang, region };
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const { slug, lang, region } = await resolveData(params, searchParams);
  try {
    const battle = await getBattleBySlug(slug, lang, region);
    const title = `${battle.question.text} — GenRank Battle`;
    const description = `측정 주 ${battle.question.weekStart} 기준, ${battle.factions.length}개 AI가 내놓은 검색 결과와 통합 Top 10 순위를 확인하고 스웜·탱크 배틀을 시작하세요. Source: GenRank.com`;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
        url: `https://genrank-battle.pages.dev/q/${encodeURIComponent(slug)}?lang=${lang}`,
      },
    };
  } catch {
    return {
      title: `질문 요약 — GenRank Battle`,
      description: "GenRank.com API의 6개 AI 검색 결과 요약 및 배틀 페이지. Source: GenRank.com",
    };
  }
}

export default async function QuestionDetailPage({ params, searchParams }: PageProps) {
  const { slug, lang, region } = await resolveData(params, searchParams);

  let battle;
  try {
    battle = await getBattleBySlug(slug, lang, region);
  } catch {
    notFound();
  }

  const aggregateTop10 = buildAggregateRankings(battle.factions, 10);
  const topCandidate = aggregateTop10[0]?.name ?? battle.factions[0]?.topAnswer ?? "";
  const genrankUrl = getGenRankQuestionUrl(battle.question.slug, lang);
  const playUrl = `/?q=${encodeURIComponent(battle.question.slug)}&lang=${lang}${
    region ? `&region=${encodeURIComponent(region)}` : ""
  }`;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-3 py-6 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          GenRank Battle 홈
        </Link>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
          {`측정 주: ${battle.question.weekStart}`}
        </span>
      </header>

      {/* Hero Summary */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            {battle.factions.length} AI Search Comparison
          </p>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            {battle.question.text}
          </h1>
          <p className="text-sm text-slate-600">
            측정 주 <strong>{battle.question.weekStart}</strong> 기준, GenRank.com API v2에서
            가져온 {battle.factions.length}개 AI의 개별 답변과 통합 순위입니다.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={playUrl}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-black text-white transition hover:bg-slate-800"
          >
            <Swords className="h-4 w-4" />
            이 질문으로 배틀 시작하기
          </Link>
          {topCandidate && (
            <>
              <a
                href={`https://search.naver.com/search.naver?query=${encodeURIComponent(topCandidate)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-slate-300"
              >
                <Search className="h-4 w-4" />
                &lsquo;{topCandidate}&rsquo; 네이버 검색
              </a>
              <a
                href={`https://map.naver.com/p/search/${encodeURIComponent(topCandidate)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-slate-300"
              >
                <MapPin className="h-4 w-4" />
                네이버 지도
              </a>
            </>
          )}
          <a
            href={genrankUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-slate-300"
          >
            <ExternalLink className="h-4 w-4" />
            GenRank.com 원본 질문
          </a>
        </div>
      </section>

      {/* Data Discovery Insights */}
      <DataInsightsCard
        questionText={battle.question.text}
        slug={battle.question.slug}
        lang={lang}
        weekStart={battle.question.weekStart}
        factions={battle.factions}
      />

      {/* Aggregate Top 10 */}
      {aggregateTop10.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-lg font-black text-slate-900">
              전체 AI 통합 순위 (1~10위)
            </h2>
            <p className="text-xs text-slate-500">
              산출 공식: (11 - 순위) × GenRank 모델 가중치 합산
            </p>
          </div>
          <ol className="flex flex-col gap-2">
            {aggregateTop10.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-xs font-black text-white">
                    {item.rank}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-600">
                    {item.mentionCount}/{item.totalModels} AI 언급
                  </span>
                  <span className="font-black text-blue-600">
                    {item.totalScore.toFixed(2)}점
                  </span>
                  <a
                    href={genrankUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 hover:border-blue-300"
                  >
                    GenRank
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 6 AI Individual Answers */}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-black text-slate-900">
          {battle.factions.length}개 AI 개별 답변
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {battle.factions.map((ai) => (
            <article
              key={ai.modelId}
              className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: ai.color }}
                  >
                    <BrandIcon modelId={ai.modelId} className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{ai.name}</h3>
                    <p className="text-[11px] text-slate-500">
                      가중치 {(ai.weight * 100).toFixed(0)}% ·{" "}
                      <a
                        href={genrankUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-blue-700 underline decoration-blue-200 hover:text-blue-600"
                      >
                        GenRank 원본
                      </a>
                    </p>
                  </div>
                </div>
              </div>

              <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-extrabold text-slate-900">
                1픽: {ai.topAnswer}
              </p>

              {ai.responseText && (
                <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">
                  {ai.responseText}
                </p>
              )}

              {ai.citations.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ai.citations.map((cit) => (
                    <a
                      key={cit.url}
                      href={cit.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-blue-600 hover:border-blue-300"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {cit.domain}
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
        {`측정 주: ${battle.question.weekStart}`} · Source:{" "}
        <a
          href={genrankUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-600"
        >
          GenRank.com 원본 질문
        </a>
        {battle.source === "snapshot" && (
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
            오프라인 스냅샷 모드
          </span>
        )}
      </footer>
    </div>
  );
}
