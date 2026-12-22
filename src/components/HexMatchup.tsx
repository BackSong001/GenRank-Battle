"use client";

import { useState } from "react";
import { Play, ShieldAlert, Swords } from "lucide-react";
import colors from "@/data/colors.json";
import type { AiFaction } from "@/lib/genrank-types";
import { BrandIcon } from "./BrandIcon";

interface HexMatchupProps {
  questionText: string;
  factions: AiFaction[];
  blindMode: boolean;
  onToggleBlind: () => void;
  onStart: () => void;
}

const SVG_SIZE = 380;
const CENTER = SVG_SIZE / 2;
const RING_RADIUS = 128;

export function HexMatchup({
  questionText,
  factions,
  blindMode,
  onToggleBlind,
  onStart,
}: HexMatchupProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const activeIndex = hoveredIndex ?? selectedIndex;
  const activeFaction = factions[activeIndex] ?? factions[0];

  const positions = factions.map((_, idx) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / Math.max(1, factions.length);
    return {
      x: CENTER + Math.cos(angle) * RING_RADIUS,
      y: CENTER + Math.sin(angle) * RING_RADIUS,
    };
  });

  return (
    <div
      className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 rounded-2xl border p-4 shadow-sm sm:p-6"
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
      }}
    >
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: colors.accent }}
          >
            6 AI Matchup · 상성표 확인
          </p>
          <h2
            className="truncate text-lg font-extrabold sm:text-xl"
            style={{ color: colors.text }}
          >
            {questionText}
          </h2>
        </div>
        <button
          type="button"
          onClick={onToggleBlind}
          className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
            blindMode
              ? "border-blue-500 bg-blue-50 text-blue-700"
              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
          }`}
        >
          {blindMode ? "답안 숨김 ON" : "답안 보기 ON"}
        </button>
      </div>

      {/* Hexagon Matchup Diagram */}
      <div className="relative w-full max-w-[380px]">
        <svg
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          className="h-auto w-full select-none"
          role="img"
          aria-label="6개 AI 육각 상성표"
        >
          <defs>
            <marker
              id="arrow-win"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L6,3 z" fill={colors.positive} />
            </marker>
            <marker
              id="arrow-lose"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L6,3 z" fill={colors.negative} />
            </marker>
          </defs>

          <circle
            cx={CENTER}
            cy={CENTER}
            r={RING_RADIUS}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />

          {activeFaction &&
            positions.map((toPos, idx) => {
              if (idx === activeIndex) return null;
              const fromPos = positions[activeIndex];
              const isWin = activeFaction.winsAgainst.includes(idx);
              const isLose = activeFaction.losesAgainst.includes(idx);
              const isDraw = activeFaction.drawsAgainst.includes(idx);

              const dx = toPos.x - fromPos.x;
              const dy = toPos.y - fromPos.y;
              const dist = Math.hypot(dx, dy) || 1;
              const pad = 42;
              const x1 = fromPos.x + (dx / dist) * pad;
              const y1 = fromPos.y + (dy / dist) * pad;
              const x2 = toPos.x - (dx / dist) * pad;
              const y2 = toPos.y - (dy / dist) * pad;

              if (isWin) {
                return (
                  <line
                    key={`win-${idx}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={colors.positive}
                    strokeWidth="3"
                    markerEnd="url(#arrow-win)"
                    opacity={0.95}
                  />
                );
              }
              if (isLose) {
                return (
                  <line
                    key={`lose-${idx}`}
                    x1={x2}
                    y1={y2}
                    x2={x1}
                    y2={y1}
                    stroke={colors.negative}
                    strokeWidth="2.5"
                    markerEnd="url(#arrow-lose)"
                    opacity={0.85}
                  />
                );
              }
              if (isDraw) {
                return (
                  <line
                    key={`draw-${idx}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#94A3B8"
                    strokeWidth="2"
                    strokeDasharray="6 5"
                    opacity={0.8}
                  />
                );
              }
              return null;
            })}

          <text
            x={CENTER}
            y={CENTER - 8}
            textAnchor="middle"
            className="fill-slate-400 text-[10px] font-bold uppercase tracking-widest"
          >
            Matchup
          </text>
          <text
            x={CENTER}
            y={CENTER + 10}
            textAnchor="middle"
            className="fill-slate-900 text-[13px] font-black"
          >
            2승 · 2패 · 1무
          </text>

          {factions.map((faction, idx) => {
            const pos = positions[idx];
            const isActive = idx === activeIndex;
            const isWin = activeFaction?.winsAgainst.includes(idx);
            const isLose = activeFaction?.losesAgainst.includes(idx);

            return (
              <g
                key={faction.modelId}
                transform={`translate(${pos.x}, ${pos.y})`}
                onClick={() => setSelectedIndex(idx)}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${faction.name} 상성 보기`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedIndex(idx);
                  }
                }}
              >
                <circle
                  r={isActive ? 40 : 35}
                  fill="#FFFFFF"
                  stroke={isActive ? colors.text : faction.color}
                  strokeWidth={isActive ? 3.5 : 2.5}
                />
                <circle r={24} fill={faction.color} />
                <foreignObject x={-12} y={-20} width={24} height={24}>
                  <div className="flex h-6 w-6 items-center justify-center text-white">
                    <BrandIcon modelId={faction.modelId} className="h-5 w-5" />
                  </div>
                </foreignObject>
                <text
                  y={14}
                  textAnchor="middle"
                  className="fill-white text-[9.5px] font-black"
                >
                  {faction.unitCount}개
                </text>
                <text
                  y={51}
                  textAnchor="middle"
                  className="fill-slate-700 text-[9.5px] font-bold"
                >
                  {faction.shortName}
                </text>

                {idx !== activeIndex && (isWin || isLose) && (
                  <g transform="translate(24, -26)">
                    <rect
                      x={-16}
                      y={-9}
                      width={32}
                      height={16}
                      rx={8}
                      fill={isWin ? colors.positive : colors.negative}
                    />
                    <text
                      y={2}
                      textAnchor="middle"
                      className="fill-white text-[8px] font-black"
                    >
                      {isWin ? "WIN" : "LOSE"}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Active AI Matchup Summary */}
      {activeFaction && (
        <div
          data-testid="matchup-summary"
          className="grid w-full grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-3"
        >
          <div className="flex items-start gap-2">
            <Swords className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold text-emerald-700">이김 (전향시킴)</p>
              <p className="text-slate-700">
                {activeFaction.winsAgainst
                  .map((i) => factions[i]?.shortName)
                  .filter(Boolean)
                  .join(", ") || "-"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold text-rose-700">짐 (전향당함)</p>
              <p className="text-slate-700">
                {activeFaction.losesAgainst
                  .map((i) => factions[i]?.shortName)
                  .filter(Boolean)
                  .join(", ") || "-"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <span className="mt-0.5 inline-block h-3 w-3 shrink-0 rounded-full bg-slate-400" />
            <div>
              <p className="font-bold text-slate-600">무승부 (탄성 반사)</p>
              <p className="text-slate-700">
                {activeFaction.drawsAgainst
                  .map((i) => factions[i]?.shortName)
                  .filter(Boolean)
                  .join(", ") || "-"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 6 AI Cards Grid */}
      <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
        {factions.map((faction, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={faction.modelId}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              data-testid={`faction-card-${idx}`}
              className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition ${
                isActive
                  ? "border-slate-900 bg-slate-50 shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: faction.color }}
                  >
                    <BrandIcon modelId={faction.modelId} className="h-3 w-3" />
                  </span>
                  {faction.shortName}
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                  {faction.unitCount}개
                </span>
              </div>
              <p className="line-clamp-1 text-[11px] text-slate-600">
                {blindMode ? "승리 후 답안 공개" : `1픽: ${faction.topAnswer}`}
              </p>
              <p className="text-[10px] text-slate-400">
                가중치 {(faction.weight * 100).toFixed(0)}%
              </p>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onStart}
        data-testid="start-battle-btn"
        className="flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base font-black text-white shadow-sm transition hover:opacity-90 active:scale-[0.99]"
        style={{ backgroundColor: colors.primary }}
      >
        <Play className="h-5 w-5 fill-current" />
        배틀 시작!
      </button>
    </div>
  );
}
