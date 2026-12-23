"use client";

import { useMemo, useState } from "react";
import {
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ListOrdered,
  MapPin,
  MessageSquareText,
  RotateCcw,
  Search,
  Share2,
  Trophy,
} from "lucide-react";
import colors from "@/data/colors.json";
import {
  analyzeBattleInsights,
  buildAggregateRankings,
  getGenRankQuestionUrl,
} from "@/lib/battle-builder";
import { downloadWeeklyRematchIcs } from "@/lib/calendar";
import type { AiFaction, LanguageCode } from "@/lib/genrank-types";
import { BrandIcon } from "./BrandIcon";

interface ResultCardProps {
  questionText: string;
  slug?: string;
  lang?: LanguageCode;
  weekStart?: string;
  factions: AiFaction[];
  winnerIndices: number[];
  elapsedSec: number;
  onReplay: () => void;
  onBackToMatchup: () => void;
}

type DetailTab = "others" | "aggregate";

export function ResultCard({
  questionText,
  slug,
  lang = "ko",
  weekStart,
  factions,
  winnerIndices,
  elapsedSec,
  onReplay,
  onBackToMatchup,
}: ResultCardProps) {
  const [detailTab, setDetailTab] = useState<DetailTab>("others");
  const [showOthers, setShowOthers] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [selectedRankId, setSelectedRankId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const winners = winnerIndices
    .map((idx) => factions[idx])
    .filter((f): f is AiFaction => Boolean(f));
  const aggregateTop10 = useMemo(() => buildAggregateRankings(factions, 10), [factions]);
  const insights = useMemo(() => analyzeBattleInsights(factions), [factions]);

  if (winners.length === 0) return null;

  const isJoint = winners.length > 1;
  const winnerSet = new Set(winnerIndices);
  const others = factions.filter((_, idx) => !winnerSet.has(idx));
  const primaryWinner = winners[0];
  const consensusTop1 = insights.consensusTop1;
  const matchesConsensus =
    consensusTop1 !== null &&
    winners.some(
      (w) => w.topAnswer.trim().toLowerCase() === consensusTop1.name.trim().toLowerCase()
    );

  const toggleExpand = (modelId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(modelId)) next.delete(modelId);
      else next.add(modelId);
      return next;
    });
  };

  const handleShare = async () => {
    const winnerText = winners.map((w) => `${w.name} (${w.topAnswer})`).join(" & ");
    const shareUrl = slug
      ? `https://genrank-battle.pages.dev/q/${encodeURIComponent(slug)}?lang=${lang}`
      : "https://genrank-battle.pages.dev";
    const text = `[GenRank Battle] "${questionText}"\n${isJoint ? "공동 승자" : "최후 승자"}: ${winnerText}\n자세히 보기: ${shareUrl}\nSource: GenRank.com`;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: `GenRank Battle — ${questionText}`,
          text,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore user cancel or clipboard permission errors
    }
  };

  const handleDownloadRematchCalendar = () => {
    if (!slug || !weekStart) return;
    downloadWeeklyRematchIcs({
      questionText,
      slug,
      weekStart,
      winnerAnswer: primaryWinner.topAnswer,
      lang,
    });
  };

  return (
    <div
      data-testid="result-card"
      className="mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            {winners.map((w) => (
              <div
                key={w.modelId}
                className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm ring-2 ring-white"
                style={{ backgroundColor: w.color }}
              >
                <BrandIcon modelId={w.modelId} className="h-7 w-7" />
              </div>
            ))}
          </div>
          <div>
            <p className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-blue-600">
              <Trophy className="h-3.5 w-3.5" />
              {isJoint ? "Joint Victory" : "Final Winner"} · {elapsedSec.toFixed(1)}s
            </p>
            <h3 className="text-xl font-black text-slate-900">
              {isJoint
                ? `${winners.map((w) => w.shortName).join(" & ")} 공동 승리!`
                : `${winners[0].name} 승리!`}
            </h3>
          </div>
        </div>
      </div>

      {/* Winning AI(s) Actual Answers */}
      <div className={`grid gap-3 ${isJoint ? "sm:grid-cols-2" : ""}`}>
        {winners.map((winner) => {
          const isExpanded = expandedIds.has(winner.modelId);
          return (
            <div
              key={winner.modelId}
              className="rounded-xl border p-4"
              style={{
                borderColor: `${winner.color}66`,
                backgroundColor: `${winner.color}0D`,
              }}
            >
              <p className="text-xs font-bold text-slate-600">
                {isJoint
                  ? `${winner.name} 1순위 검색 결과`
                  : "최후 생존 AI의 1순위 검색 결과"}
              </p>
              <p className="mt-1 text-2xl font-black text-slate-900">
                {winner.topAnswer}
              </p>
              {winner.responseText && (
                <div className="mt-2">
                  <p
                    className={`whitespace-pre-line text-sm leading-relaxed text-slate-700 ${
                      isExpanded ? "" : "line-clamp-4"
                    }`}
                  >
                    {winner.responseText}
                  </p>
                  {winner.responseText.length > 140 && (
                    <button
                      type="button"
                      data-testid={`expand-winner-${winner.index}`}
                      onClick={() => toggleExpand(winner.modelId)}
                      className="mt-1.5 text-xs font-bold text-blue-600 hover:text-blue-500"
                    >
                      {isExpanded ? "접기 ▲" : "더보기 ▼"}
                    </button>
                  )}
                </div>
              )}

              {winner.entities.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(isExpanded ? winner.entities : winner.entities.slice(0, 6)).map(
                    (ent) => (
                      <span
                        key={`${ent.id}-${ent.rank}`}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                      >
                        {ent.rank ? `#${ent.rank} ` : ""}
                        {ent.name}
                      </span>
                    )
                  )}
                </div>
              )}

              {winner.citations.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {(isExpanded ? winner.citations : winner.citations.slice(0, 3)).map(
                    (cit) => (
                      <a
                        key={cit.url}
                        href={cit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-600 hover:border-blue-400"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {cit.domain}
                      </a>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Consensus vs Battle Outcome Comparison */}
      {consensusTop1 && (
        <div
          data-testid="consensus-vs-battle"
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            matchesConsensus
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          {matchesConsensus ? (
            <>
              통합 순위 1위(<strong>{consensusTop1.name}</strong>,{" "}
              {consensusTop1.mentionCount}/{consensusTop1.totalModels} AI 언급)가 배틀에서도 최종 우승했습니다.
            </>
          ) : (
            <>
              이변 발생! 통합 순위 1위는 <strong>{consensusTop1.name}</strong>(
              {consensusTop1.mentionCount}/{consensusTop1.totalModels} AI 언급)였지만, 배틀에서는{" "}
              <strong>{primaryWinner.topAnswer}</strong>({primaryWinner.shortName})가 승리했습니다.
            </>
          )}
        </div>
      )}

      {/* Next-Step Action Links (Search, Map & Next Week Calendar Rematch) */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <a
          href={`https://search.naver.com/search.naver?query=${encodeURIComponent(primaryWinner.topAnswer)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
        >
          <Search className="h-4 w-4 shrink-0 text-slate-600" />
          &lsquo;{primaryWinner.topAnswer}&rsquo; 바로 검색
        </a>
        <a
          href={`https://map.naver.com/p/search/${encodeURIComponent(primaryWinner.topAnswer)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
        >
          <MapPin className="h-4 w-4 shrink-0 text-slate-600" />
          지도에서 바로 찾기
        </a>
        {slug && weekStart && (
          <button
            type="button"
            data-testid="rematch-ics-btn"
            onClick={handleDownloadRematchCalendar}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 transition hover:bg-blue-100"
          >
            <CalendarPlus className="h-4 w-4 shrink-0 text-blue-700" />
            다음 주 재대결 알림(.ics)
          </button>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onReplay}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black text-white transition hover:opacity-90"
          style={{ backgroundColor: colors.primary }}
        >
          <RotateCcw className="h-4 w-4" />
          다시 배틀
        </button>
        <button
          type="button"
          onClick={onBackToMatchup}
          className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-slate-300"
        >
          상성표 보기
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-slate-300"
        >
          <Share2 className="h-4 w-4" />
          {copied ? "복사됨!" : "단톡방 공유"}
        </button>
      </div>

      {/* Detail Tabs: Other AIs vs Unified Top 10 Aggregate Ranking */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="compare-others-btn"
            onClick={() => {
              if (detailTab === "others") setShowOthers((prev) => !prev);
              else {
                setDetailTab("others");
                setShowOthers(true);
              }
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold transition sm:text-sm ${
              showOthers && detailTab === "others"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <MessageSquareText className="h-4 w-4" />
            다른 {others.length}개 AI 답변
            {showOthers && detailTab === "others" ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            data-testid="aggregate-ranking-btn"
            onClick={() => {
              if (detailTab === "aggregate") setShowOthers((prev) => !prev);
              else {
                setDetailTab("aggregate");
                setShowOthers(true);
              }
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold transition sm:text-sm ${
              showOthers && detailTab === "aggregate"
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <ListOrdered className="h-4 w-4" />
            전체 AI 통합 순위 (1~10위)
            {showOthers && detailTab === "aggregate" ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Tab 1: Other 5 AIs */}
        {showOthers && detailTab === "others" && others.length > 0 && (
          <div
            data-testid="other-ai-list"
            className="mt-2 grid gap-2 border-t border-slate-200 pt-2.5 sm:grid-cols-2"
          >
            {others.map((ai) => {
              const isExpanded = expandedIds.has(ai.modelId);
              return (
                <div
                  key={ai.modelId}
                  className="rounded-lg border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <span
                        className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: ai.color }}
                      >
                        <BrandIcon modelId={ai.modelId} className="h-3 w-3" />
                      </span>
                      {ai.name}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      초기 {ai.unitCount}개
                      {slug && (
                        <>
                          {" · "}
                          <a
                            href={getGenRankQuestionUrl(slug, lang)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-700 underline decoration-blue-200 hover:text-blue-600"
                          >
                            GenRank
                          </a>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    1픽: {ai.topAnswer}
                  </p>
                  {ai.responseText && (
                    <div className="mt-1">
                      <p
                        className={`whitespace-pre-line text-[11px] leading-relaxed text-slate-500 ${
                          isExpanded ? "" : "line-clamp-2"
                        }`}
                      >
                        {ai.responseText}
                      </p>
                      {ai.responseText.length > 70 && (
                        <button
                          type="button"
                          onClick={() => toggleExpand(ai.modelId)}
                          className="mt-1 text-[11px] font-bold text-blue-600 hover:text-blue-500"
                        >
                          {isExpanded ? "접기 ▲" : "더보기 ▼"}
                        </button>
                      )}
                    </div>
                  )}
                  {isExpanded && ai.citations.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {ai.citations.map((cit) => (
                        <a
                          key={cit.url}
                          href={cit.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-600"
                        >
                          <ExternalLink className="h-2.5 w-2.5" />
                          {cit.domain}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Unified AI Top 10 Leaderboard with Clickable Breakdown */}
        {showOthers && detailTab === "aggregate" && (
          <div
            data-testid="aggregate-ranking-list"
            className="mt-2 flex flex-col gap-1.5 border-t border-slate-200 pt-2.5"
          >
            <p className="px-1 text-[11px] text-slate-500">
              각 순위를 클릭하면 산출 근거(순위 점수 × GenRank 모델 가중치 합산)를 볼 수 있습니다.
            </p>
            {aggregateTop10.length === 0 && (
              <p className="rounded-lg bg-white p-3 text-center text-xs text-slate-500">
                집계할 추천 엔티티가 없습니다.
              </p>
            )}
            {aggregateTop10.map((item) => {
              const isOpen = selectedRankId === item.id;
              return (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-lg border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    data-testid={`agg-row-${item.rank}`}
                    onClick={() => setSelectedRankId(isOpen ? null : item.id)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-slate-50"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black ${
                          item.rank === 1
                            ? "bg-amber-400 text-slate-950"
                            : item.rank <= 3
                              ? "bg-slate-900 text-white"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.rank}
                      </span>
                      <span className="truncate text-sm font-extrabold text-slate-900">
                        {item.name}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 text-xs">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {item.mentionCount}/{item.totalModels} AI
                      </span>
                      <span className="font-black text-blue-600">
                        {item.totalScore.toFixed(2)}점
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div
                      data-testid={`agg-detail-${item.rank}`}
                      className="border-t border-slate-100 bg-slate-50 px-3 py-2.5 text-xs"
                    >
                      <p className="mb-1.5 font-bold text-slate-700">
                        산출 근거 · 공식: (11 - 순위) × GenRank 가중치
                      </p>
                      <div className="flex flex-col gap-1">
                        {item.breakdown.map((b) => (
                          <div
                            key={`${item.id}-${b.modelId}`}
                            className="flex items-center justify-between gap-2 rounded bg-white px-2.5 py-1.5 border border-slate-200/70"
                          >
                            <span className="flex items-center gap-1.5 font-bold text-slate-800">
                              <span
                                className="flex h-4 w-4 items-center justify-center rounded-full text-white"
                                style={{ backgroundColor: b.color }}
                              >
                                <BrandIcon modelId={b.modelId} className="h-2.5 w-2.5" />
                              </span>
                              {b.shortName}
                            </span>
                            <span className="text-[11px] text-slate-600">
                              #{b.rank}위 ({b.rankPoints}점) × {(b.weight * 100).toFixed(0)}% ={" "}
                              <strong className="text-slate-900">
                                {b.contribution.toFixed(2)}점
                              </strong>
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2 text-right text-[11px] font-extrabold text-blue-700">
                        합계: {item.totalScore.toFixed(2)}점
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs text-slate-500">
        {weekStart && (
          <span
            data-testid="result-week-start"
            className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700"
          >
            {`측정 주: ${weekStart}`}
          </span>
        )}
        <span>
          Source:{" "}
          <a
            href={slug ? getGenRankQuestionUrl(slug, lang) : "https://www.genrank.com"}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-600"
          >
            GenRank.com{slug ? " 원본 질문" : ""}
          </a>
        </span>
        {slug && (
          <a
            href={`/q/${encodeURIComponent(slug)}?lang=${lang}`}
            className="font-semibold text-blue-600 underline decoration-blue-200 underline-offset-2 hover:text-blue-500"
          >
            질문 요약 페이지
          </a>
        )}
      </div>
    </div>
  );
}
