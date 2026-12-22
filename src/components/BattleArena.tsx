"use client";

import { useEffect, useRef, useState } from "react";
import { FastForward, RotateCcw, Video, VideoOff, Volume2, VolumeX } from "lucide-react";
import type { AiFaction } from "@/lib/genrank-types";
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  createSimulation,
  drainSimEvents,
  stepSimulation,
  type SwarmSimulation,
} from "@/lib/sim/engine";
import { renderSimulation } from "@/lib/sim/renderer";
import { isRecordingSupported, startCanvasRecording, type CanvasRecorderHandle } from "@/lib/sim/recorder";
import { soundEngine } from "@/lib/sim/sound";
import { BrandIcon } from "./BrandIcon";

interface BattleArenaProps {
  factions: AiFaction[];
  battleRunKey: number;
  slug: string;
  onFinish: (winnerIndex: number, finalCounts: number[], elapsedSec: number) => void;
  onReplay: () => void;
  onBackToMatchup: () => void;
}

export function BattleArena({
  factions,
  battleRunKey,
  slug,
  onFinish,
  onReplay,
  onBackToMatchup,
}: BattleArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<SwarmSimulation | null>(null);
  const finishReportedRef = useRef(false);
  const recorderRef = useRef<CanvasRecorderHandle | null>(null);
  const speedRef = useRef(1);
  const onFinishRef = useRef(onFinish);

  const [speed, setSpeed] = useState<1 | 2>(1);
  const [muted, setMuted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [liveCounts, setLiveCounts] = useState<number[]>(() =>
    factions.map((f) => f.unitCount)
  );
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setCanRecord(isRecordingSupported());
    });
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

    // Set internal canvas resolution (9:16-friendly crisp rendering)
    canvas.width = ARENA_WIDTH;
    canvas.height = ARENA_HEIGHT;

    const sim = createSimulation(factions, Date.now() + battleRunKey * 7919);
    simRef.current = sim;
    finishReportedRef.current = false;
    setLiveCounts(sim.counts.slice());
    setStatusBanner(null);

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudUpdate = 0;

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      stepSimulation(sim, dt, speedRef.current);
      renderSimulation(ctx, sim);

      const events = drainSimEvents(sim);
      for (const ev of events) {
        if (ev.type === "CONVERT") {
          soundEngine.playConvert();
        } else if (ev.type === "ONLY_ONE_LEFT") {
          soundEngine.playOnlyOne();
          setStatusBanner(ev.label ?? "ONLY 1 LEFT!");
        } else if (ev.type === "ELIMINATED") {
          soundEngine.playEliminated();
          setStatusBanner(ev.label ?? null);
        } else if (ev.type === "FINAL_FINISH") {
          soundEngine.playOnlyOne();
          setStatusBanner(ev.label ?? "FINAL FINISH!");
        } else if (ev.type === "SUDDEN_DEATH") {
          setStatusBanner("SUDDEN DEATH! WALLS CLOSING IN");
        } else if (ev.type === "WINNER") {
          soundEngine.playWinner();
          setStatusBanner(ev.label ?? null);
          if (recorderRef.current) {
            setTimeout(() => {
              recorderRef.current?.stop();
              recorderRef.current = null;
            }, 900);
          }
        }
      }

      if (now - lastHudUpdate > 120 || sim.finished) {
        lastHudUpdate = now;
        setLiveCounts(sim.counts.slice());
      }

      if (sim.finished && !finishReportedRef.current && sim.winnerTeam !== null) {
        finishReportedRef.current = true;
        onFinishRef.current(sim.winnerTeam, sim.counts.slice(), sim.elapsed);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      if (recorderRef.current) {
        recorderRef.current.stop();
        recorderRef.current = null;
      }
    };
  }, [factions, battleRunKey]);

  const handleToggleRecord = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (recording) {
      recorderRef.current?.stop();
      recorderRef.current = null;
      setRecording(false);
      return;
    }
    const handle = startCanvasRecording(
      canvas,
      `genrank-battle-${slug}.webm`,
      () => setRecording(false)
    );
    if (handle) {
      recorderRef.current = handle;
      setRecording(true);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col items-center gap-3">
      {/* Controls Bar */}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSpeed((prev) => (prev === 1 ? 2 : 1))}
            data-testid="speed-toggle-btn"
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              speed === 2
                ? "border-blue-500 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
            }`}
          >
            <FastForward className="h-3.5 w-3.5" />
            {speed}x
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            data-testid="mute-toggle-btn"
            aria-label={muted ? "음소거 해제" : "음소거"}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-300"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {muted ? "OFF" : "SFX"}
          </button>

          <button
            type="button"
            onClick={handleToggleRecord}
            disabled={!canRecord}
            data-testid="record-btn"
            title={canRecord ? "9:16 WebM 녹화" : "이 브라우저는 캔버스 녹화를 지원하지 않습니다"}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
              recording
                ? "border-rose-500 bg-rose-50 text-rose-700"
                : canRecord
                  ? "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
                  : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300"
            }`}
          >
            {recording ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
            {recording ? "중지" : "9:16 녹화"}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReplay}
            data-testid="replay-btn"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            리플레이
          </button>
          <button
            type="button"
            onClick={onBackToMatchup}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:border-slate-300"
          >
            상성표
          </button>
        </div>
      </div>

      {/* Arena Canvas */}
      <div className="relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <canvas
          ref={canvasRef}
          data-testid="battle-canvas"
          className="block h-auto w-full"
        />
      </div>

      {/* Accessible DOM counter readout for quick scanning & E2E */}
      <div
        data-testid="live-counters"
        className="grid w-full grid-cols-3 gap-1.5 sm:grid-cols-6"
      >
        {factions.map((f, idx) => {
          const count = liveCounts[idx] ?? 0;
          return (
            <div
              key={f.modelId}
              className={`flex flex-col items-center rounded-lg border px-2 py-1.5 text-center text-[11px] font-bold ${
                count === 0
                  ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                  : "border-slate-200 bg-white text-slate-900 shadow-xs"
              }`}
            >
              <span
                className="mb-0.5 flex h-5 w-5 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: count === 0 ? "#94A3B8" : f.color }}
              >
                <BrandIcon modelId={f.modelId} className="h-3 w-3" />
              </span>
              <span className="block truncate text-[10px] text-slate-500">
                {f.shortName}
              </span>
              <span className="text-sm font-black">{count}</span>
            </div>
          );
        })}
      </div>

      {statusBanner && (
        <p
          data-testid="status-banner"
          className="rounded-full border border-blue-200 bg-blue-50 px-4 py-1 text-xs font-extrabold tracking-wide text-blue-700"
        >
          {statusBanner}
        </p>
      )}
    </div>
  );
}
