"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RotateCcw,
  Share2,
  Trophy,
} from "lucide-react";
import colors from "@/data/colors.json";
import type { AiFaction } from "@/lib/genrank-types";
import { BrandIcon } from "./BrandIcon";

interface ResultCardProps {
  questionText: string;
  factions: AiFaction[];
  winnerIndices: number[];
  elapsedSec: number;
  onReplay: () => void;
  onBackToMatchup: () => void;
}

export function ResultCard({
  questionText,
  factions,
  winnerIndices,
  elapsedSec,
  onReplay,
  onBackToMatchup,
}: ResultCardProps) {
  const [showOthers, setShowOthers] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [copied, setCopied] = useState(false);

  const winners = winnerIndices
    .map((idx) => factions[idx])
    .filter((f): f is AiFaction => Boolean(f));
  if (winners.length === 0) return null;

  const isJoint = winners.length > 1;
  const winnerSet = new Set(winnerIndices);
  const others = factions.filter((_, idx) => !winnerSet.has(idx));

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
    const text = `[GenRank Battle] "${questionText}"\n${isJoint ? "공동 승자" : "최후 승자"}: ${winnerText}\nSource: GenRank.com`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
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

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onReplay}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black text-white transition hover:opacity-90"
          style={{ backgroundColor: colors.primary }}
        >
          <RotateCcw className="h-4 w-4" />
          다시 배틀
        </button>
        <button
          type="button"
          onClick={onBackToMatchup}
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-slate-300"
        >
          상성표 보기
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 hover:border-slate-300"
        >
          <Share2 className="h-4 w-4" />
          {copied ? "복사됨!" : "결과 공유"}
        </button>
      </div>

      {/* Compare Other AIs */}
      {others.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50">
          <button
            type="button"
            data-testid="compare-others-btn"
            onClick={() => setShowOthers((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-bold text-slate-700 hover:text-slate-900"
          >
            <span>다른 {others.length}개 AI는 뭐라고 답했을까?</span>
            {showOthers ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showOthers && (
            <div
              data-testid="other-ai-list"
              className="grid gap-2 border-t border-slate-200 p-3 sm:grid-cols-2"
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
        </div>
      )}

      <p className="text-center text-xs text-slate-500">
        Source:{" "}
        <a
          href="https://www.genrank.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-600"
        >
          GenRank.com
        </a>
      </p>
    </div>
  );
}
