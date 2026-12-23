"use client";

import { useEffect, useRef, useState } from "react";
import {
  FastForward,
  Play,
  RotateCcw,
  Shuffle,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import colors from "@/data/colors.json";
import type { AiFaction } from "@/lib/genrank-types";
import {
  isRecordingSupported,
  startCanvasRecording,
  type CanvasRecorderHandle,
} from "@/lib/sim/recorder";
import { soundEngine } from "@/lib/sim/sound";
import {
  ALL_TERRITORY_TRAITS,
  TERR_ARENA_H,
  TERR_ARENA_W,
  TRAIT_META,
  createTerritorySimulation,
  drainTerritoryEvents,
  shuffleTraits,
  stepTerritorySimulation,
  type TerritoryTrait,
} from "@/lib/sim/territory-engine";
import { renderTerritorySimulation } from "@/lib/sim/territory-renderer";
import { BrandIcon } from "./BrandIcon";

interface TerritoryArenaProps {
  factions: AiFaction[];
  slug: string;
  questionText: string;
  onFinish: (winnerIndices: number[], elapsedSec: number) => void;
}

export function TerritoryArena({
  factions,
  slug,
  questionText,
  onFinish,
}: TerritoryArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<CanvasRecorderHandle | null>(null);
  const finishReportedRef = useRef(false);
  const speedRef = useRef(1);
  const onFinishRef = useRef(onFinish);

  const [traits, setTraits] = useState<TerritoryTrait[]>(() =>
    ALL_TERRITORY_TRAITS.slice(0, factions.length)
  );
  const [runKey, setRunKey] = useState(0); // 0 = ready preview
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [muted, setMuted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [cellCounts, setCellCounts] = useState<number[]>(() =>
    factions.map(() => 0)
  );

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const id = requestAnimationFrame(() => setCanRecord(isRecordingSupported()));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = TERR_ARENA_W;
    canvas.height = TERR_ARENA_H;

    const sim = createTerritorySimulation(
      factions,
      traits,
      Date.now() + runKey * 6151,
      runKey > 1
    );
    finishReportedRef.current = false;
    setCellCounts(sim.counts.slice());
    renderTerritorySimulation(ctx, sim);

    if (runKey === 0) return;

    let rafId = 0;
    let last = performance.now();
    let lastHud = 0;

    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      stepTerritorySimulation(sim, dt, speedRef.current);
      renderTerritorySimulation(ctx, sim);

      for (const ev of drainTerritoryEvents(sim)) {
        if (ev.type === "CAPTURE") soundEngine.playConvert();
        else if (ev.type === "NOVA") soundEngine.playOnlyOne();
        else if (ev.type === "WIPED_OUT") soundEngine.playEliminated();
        else if (ev.type === "WINNER") {
          soundEngine.playWinner();
          if (recorderRef.current) {
            setTimeout(() => {
              recorderRef.current?.stop();
              recorderRef.current = null;
            }, 900);
          }
        }
      }

      if (now - lastHud > 140 || sim.finished) {
        lastHud = now;
        setCellCounts(sim.counts.slice());
      }

      if (sim.finished && !finishReportedRef.current && sim.winnerTeam !== null) {
        finishReportedRef.current = true;
        onFinishRef.current([sim.winnerTeam], sim.elapsed);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      recorderRef.current?.stop();
      recorderRef.current = null;
    };
  }, [factions, traits, runKey]);

  const handleShuffle = () => {
    setTraits(shuffleTraits(Date.now()).slice(0, factions.length));
    setRunKey(0);
  };

  const handleToggleRecord = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (recording) {
      recorderRef.current?.stop();
      recorderRef.current = null;
      setRecording(false);
      return;
    }
    const h = startCanvasRecording(canvas, `genrank-territory-${slug}.webm`, () =>
      setRecording(false)
    );
    if (h) {
      recorderRef.current = h;
      setRecording(true);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-3">
      <div className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-center shadow-xs">
        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
          Territory Control · 6종 고유 특성 땅따먹기
        </p>
        <p className="truncate text-sm font-extrabold text-slate-900">{questionText}</p>
      </div>

      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
            data-testid="territory-speed-btn"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
              speed === 2
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-slate-50 text-slate-700"
            }`}
          >
            <FastForward className="h-3.5 w-3.5" />
            {speed}x
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            data-testid="shuffle-traits-btn"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-300"
          >
            <Shuffle className="h-3.5 w-3.5" />
            특성 섞기
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-bold text-slate-700"
            aria-label={muted ? "음소거 해제" : "음소거"}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleToggleRecord}
            disabled={!canRecord}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-bold ${
              recording
                ? "border-rose-500 bg-rose-50 text-rose-700"
                : canRecord
                  ? "border-slate-200 bg-slate-50 text-slate-700"
                  : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300"
            }`}
            aria-label="9:16 녹화"
          >
            {recording ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          data-testid="territory-start-btn"
          className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-black text-white transition hover:opacity-90"
          style={{ backgroundColor: colors.primary }}
        >
          {runKey === 0 ? (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              배틀 시작!
            </>
          ) : (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              랜덤 재시작
            </>
          )}
        </button>
      </div>

      <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <canvas
          ref={canvasRef}
          data-testid="territory-canvas"
          className="block h-auto w-full"
        />
      </div>

      <div
        data-testid="territory-trait-grid"
        className="grid w-full grid-cols-2 gap-1.5 sm:grid-cols-3"
      >
        {factions.map((f, idx) => {
          const trait = traits[idx] ?? ALL_TERRITORY_TRAITS[idx % ALL_TERRITORY_TRAITS.length];
          const meta = TRAIT_META[trait];
          const count = cellCounts[idx] ?? 0;
          return (
            <div
              key={f.modelId}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                count === 0 && runKey > 0
                  ? "border-slate-200 bg-slate-100 text-slate-400"
                  : "border-slate-200 bg-white text-slate-900"
              }`}
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: count === 0 && runKey > 0 ? "#94A3B8" : f.color }}
              >
                <BrandIcon modelId={f.modelId} className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold leading-tight">
                  {f.shortName}{" "}
                  <span className="text-[10px] font-bold text-slate-500">({count}칸)</span>
                </p>
                <p className="truncate text-[10px] font-semibold text-slate-500">
                  {meta.label} · {meta.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
