"use client";

import { useEffect, useRef, useState } from "react";
import { FastForward, Play, RotateCcw, Video, VideoOff, Volume2, VolumeX } from "lucide-react";
import colors from "@/data/colors.json";
import type { AiFaction } from "@/lib/genrank-types";
import {
  isRecordingSupported,
  startCanvasRecording,
  type CanvasRecorderHandle,
} from "@/lib/sim/recorder";
import { soundEngine } from "@/lib/sim/sound";
import {
  TANK_ARENA_H,
  TANK_ARENA_W,
  createTankSimulation,
  drainTankEvents,
  stepTankSimulation,
} from "@/lib/sim/tank-engine";
import { renderTankSimulation } from "@/lib/sim/tank-renderer";
import { BrandIcon } from "./BrandIcon";

interface TankArenaProps {
  factions: AiFaction[];
  slug: string;
  questionText: string;
  onFinish: (winnerIndices: number[], elapsedSec: number) => void;
}

export function TankArena({ factions, slug, questionText, onFinish }: TankArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<CanvasRecorderHandle | null>(null);
  const finishReportedRef = useRef(false);
  const speedRef = useRef(1);
  const onFinishRef = useRef(onFinish);

  const [runKey, setRunKey] = useState(0); // 0 = ready preview
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [muted, setMuted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [canRecord, setCanRecord] = useState(false);
  const [hpList, setHpList] = useState<number[]>(() => factions.map(() => 100));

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

    canvas.width = TANK_ARENA_W;
    canvas.height = TANK_ARENA_H;

    const sim = createTankSimulation(factions, Date.now() + runKey * 9973);
    finishReportedRef.current = false;
    setHpList(sim.tanks.map((t) => t.hp));
    renderTankSimulation(ctx, sim);

    if (runKey === 0) return;

    let rafId = 0;
    let last = performance.now();
    let lastHud = 0;

    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      stepTankSimulation(sim, dt, speedRef.current);
      renderTankSimulation(ctx, sim);

      for (const ev of drainTankEvents(sim)) {
        if (ev.type === "HIT" || ev.type === "BOUNCE") soundEngine.playConvert();
        else if (ev.type === "ELIMINATED") soundEngine.playEliminated();
        else if (ev.type === "OVERDRIVE") soundEngine.playOnlyOne();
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

      if (now - lastHud > 120 || sim.finished) {
        lastHud = now;
        setHpList(sim.tanks.map((t) => t.hp));
      }

      if (sim.finished && !finishReportedRef.current && sim.winnerTeams.length > 0) {
        finishReportedRef.current = true;
        onFinishRef.current(sim.winnerTeams.slice(), sim.elapsed);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      recorderRef.current?.stop();
      recorderRef.current = null;
    };
  }, [factions, runKey]);

  const handleToggleRecord = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (recording) {
      recorderRef.current?.stop();
      recorderRef.current = null;
      setRecording(false);
      return;
    }
    const h = startCanvasRecording(canvas, `genrank-tank-${slug}.webm`, () =>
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
          Tank Free-for-All · 벽 반사 총알 개인전
        </p>
        <p className="truncate text-sm font-extrabold text-slate-900">{questionText}</p>
      </div>

      <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
            data-testid="tank-speed-btn"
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
            onClick={() => setMuted((m) => !m)}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {muted ? "OFF" : "SFX"}
          </button>
          <button
            type="button"
            onClick={handleToggleRecord}
            disabled={!canRecord}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
              recording
                ? "border-rose-500 bg-rose-50 text-rose-700"
                : canRecord
                  ? "border-slate-200 bg-slate-50 text-slate-700"
                  : "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300"
            }`}
          >
            {recording ? <VideoOff className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
            {recording ? "중지" : "9:16 녹화"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setRunKey((k) => k + 1)}
          data-testid="tank-start-btn"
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
          data-testid="tank-canvas"
          className="block h-auto w-full"
        />
      </div>

      <div
        data-testid="tank-hp-grid"
        className="grid w-full grid-cols-3 gap-1.5 sm:grid-cols-6"
      >
        {factions.map((f, idx) => {
          const hp = hpList[idx] ?? 0;
          return (
            <div
              key={f.modelId}
              className={`flex flex-col items-center gap-0.5 rounded-lg border px-2 py-1.5 text-center ${
                hp === 0
                  ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                  : "border-slate-200 bg-white text-slate-900"
              }`}
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: hp === 0 ? "#94A3B8" : f.color }}
              >
                <BrandIcon modelId={f.modelId} className="h-3 w-3" />
              </span>
              <span className="truncate text-[10px] font-bold text-slate-500">
                {f.shortName}
              </span>
              <span className="text-xs font-black">{hp} HP</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
