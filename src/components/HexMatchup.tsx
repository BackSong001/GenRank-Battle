"use client";

import { useState } from "react";
import { Play, RotateCcw, RotateCw, Save, ShieldAlert, Swords } from "lucide-react";
import colors from "@/data/colors.json";
import {
  DEFAULT_UNIT_COUNT,
  MAX_TOTAL_UNITS,
  MIN_UNIT_COUNT,
  resolveMatchup,
  validateCustomUnitCounts,
} from "@/lib/battle-builder";
import type { AiFaction } from "@/lib/genrank-types";
import { BrandIcon } from "./BrandIcon";

interface HexMatchupProps {
  questionText: string;
  factions: AiFaction[];
  rotationSteps: number;
  blindMode: boolean;
  onToggleBlind: () => void;
  onRotateClockwise: () => void;
  onSaveUnitCounts: (countsByModelId: Record<string, number>) => void;
  onStart: () => void;
}

const SVG_SIZE = 380;
const CENTER = SVG_SIZE / 2;
const RING_RADIUS = 128;

export function HexMatchup({
  questionText,
  factions,
  rotationSteps,
  blindMode,
  onToggleBlind,
  onRotateClockwise,
  onSaveUnitCounts,
  onStart,
}: HexMatchupProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [draftCounts, setDraftCounts] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const f of factions) map[f.modelId] = f.unitCount;
    return map;
  });

  // Keep draft synced when factions change (e.g., language switch)
  const mergedDraft: Record<string, number> = {};
  for (const f of factions) {
    mergedDraft[f.modelId] = draftCounts[f.modelId] ?? f.unitCount;
  }
  const validation = validateCustomUnitCounts(factions, mergedDraft);

  const activeIndex = hoveredIndex ?? selectedIndex;
  const activeFaction = factions[activeIndex] ?? factions[0];
  const n = Math.max(1, factions.length);

  // Fixed hexagon slot coordinates (arrows live here)
  const slotPositions = factions.map((_, slot) => {
    const angle = -Math.PI / 2 + (slot * Math.PI * 2) / n;
    return {
      x: CENTER + Math.cos(angle) * RING_RADIUS,
      y: CENTER + Math.sin(angle) * RING_RADIUS,
    };
  });

  // Anchor faction 0 at top slot and rotate factions 1..n-1 clockwise so every click changes real matchups
  const ringLen = Math.max(1, n - 1);
  const shift = ((rotationSteps % ringLen) + ringLen) % ringLen;
  const getSlotOf = (factionIdx: number) => {
    if (factionIdx === 0 || n <= 2) return factionIdx;
    return 1 + ((factionIdx - 1 + shift) % ringLen);
  };

  const activeSlot = getSlotOf(activeIndex);
  const activeWins: number[] = [];
  const activeLoses: number[] = [];
  const activeDraws: number[] = [];
  for (let i = 0; i < factions.length; i++) {
    if (i === activeIndex) continue;
    const outcome = resolveMatchup(activeSlot, getSlotOf(i), n);
    if (outcome === "win") activeWins.push(i);
    else if (outcome === "lose") activeLoses.push(i);
    else if (outcome === "draw") activeDraws.push(i);
  }

  const handleCountChange = (modelId: string, rawValue: string) => {
    const parsed = rawValue === "" ? 0 : parseInt(rawValue, 10);
    setDraftCounts((prev) => ({
      ...prev,
      [modelId]: Number.isFinite(parsed) ? parsed : 0,
    }));
    setSavedNotice(false);
  };

  const handleSave = () => {
    if (!validation.valid) return;
    onSaveUnitCounts(validation.counts);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleReset = () => {
    const defaults: Record<string, number> = {};
    for (const f of factions) defaults[f.modelId] = DEFAULT_UNIT_COUNT;
    setDraftCounts(defaults);
    onSaveUnitCounts(defaults);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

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

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRotateClockwise}
            data-testid="rotate-matchup-btn"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
          >
            <RotateCw className="h-3.5 w-3.5" />
            시계방향 회전
          </button>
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

          {/* Fixed matchup arrows based on current slot assignments */}
          {activeFaction &&
            factions.map((_, idx) => {
              if (idx === activeIndex) return null;
              const fromPos = slotPositions[activeSlot];
              const toPos = slotPositions[getSlotOf(idx)];
              const isWin = activeWins.includes(idx);
              const isLose = activeLoses.includes(idx);
              const isDraw = activeDraws.includes(idx);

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

          {/* AI nodes glide smoothly to their new slot coordinates; arrows stay anchored to slots */}
          {factions.map((faction, idx) => {
            const targetSlot = getSlotOf(idx);
            const pos = slotPositions[targetSlot];
            const isActive = idx === activeIndex;
            const isWin = activeWins.includes(idx);
            const isLose = activeLoses.includes(idx);

            return (
              <g
                key={faction.modelId}
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                  transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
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
                {activeWins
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
                {activeLoses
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
                {activeDraws
                  .map((i) => factions[i]?.shortName)
                  .filter(Boolean)
                  .join(", ") || "-"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 6 AI Cards & Custom Unit Counts */}
      <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3">
        {factions.map((faction, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={faction.modelId}
              onClick={() => setSelectedIndex(idx)}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              data-testid={`faction-card-${idx}`}
              className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left transition ${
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
                <input
                  type="number"
                  min={MIN_UNIT_COUNT}
                  max={MAX_TOTAL_UNITS}
                  value={mergedDraft[faction.modelId]}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => handleCountChange(faction.modelId, e.target.value)}
                  data-testid={`unit-input-${idx}`}
                  aria-label={`${faction.shortName} 유닛 수`}
                  className="w-14 rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-right text-xs font-extrabold text-slate-900 outline-none focus:border-blue-500"
                />
              </div>
              <p className="line-clamp-1 text-[11px] text-slate-600">
                {blindMode ? "승리 후 답안 공개" : `1픽: ${faction.topAnswer}`}
              </p>
            </div>
          );
        })}
      </div>

      {/* Custom Unit Count Save Bar */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-700">
          <span
            data-testid="unit-total-label"
            className={validation.valid ? "text-slate-800" : "text-rose-600"}
          >
            합계 {validation.total} / {MAX_TOTAL_UNITS}개
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            (최소 {MIN_UNIT_COUNT}개)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 hover:border-slate-300"
          >
            <RotateCcw className="h-3 w-3" />
            기본값({DEFAULT_UNIT_COUNT})
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!validation.valid}
            data-testid="save-units-btn"
            className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <Save className="h-3 w-3" />
            {savedNotice ? "저장됨!" : "설정 저장"}
          </button>
        </div>
      </div>

      {validation.error && (
        <p className="w-full rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
          {validation.error}
        </p>
      )}

      <button
        type="button"
        onClick={onStart}
        disabled={!validation.valid}
        data-testid="start-battle-btn"
        className="flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base font-black text-white shadow-sm transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        style={{ backgroundColor: colors.primary }}
      >
        <Play className="h-5 w-5 fill-current" />
        배틀 시작!
      </button>
    </div>
  );
}
