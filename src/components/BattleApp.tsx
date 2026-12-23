"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarPlus,
  Clock,
  Crosshair,
  ExternalLink,
  History,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Swords,
  Trash2,
  Undo2,
} from "lucide-react";
import benchmarkData from "@/data/korean-benchmark.json";
import { BattleArena } from "@/components/BattleArena";
import { DataInsightsCard } from "@/components/DataInsightsCard";
import { HexMatchup } from "@/components/HexMatchup";
import {
  CountUpNumber,
  handleMagneticLeave,
  handleMagneticMove,
  handleSpotlightMove,
} from "@/components/MotionPrimitives";
import { ResultCard } from "@/components/ResultCard";
import { TankArena } from "@/components/TankArena";
import {
  applyCustomUnitCounts,
  getGenRankQuestionUrl,
  rotateFactions,
} from "@/lib/battle-builder";
import { downloadWeeklyRematchIcs } from "@/lib/calendar";
import type {
  BattlePayload,
  FeaturedQuestion,
  LanguageCode,
  RegionSummary,
} from "@/lib/genrank-types";

type GameTab = "swarm" | "tank";
type Phase = "pick" | "battle" | "result";

interface BattleHistoryEntry {
  slug: string;
  questionText: string;
  lang: LanguageCode;
  weekStart: string;
  mode: GameTab;
  winnerShortName: string;
  winnerTopAnswer: string;
  playedAt: string;
}

interface BattleAppProps {
  initialBattle: BattlePayload;
  initialFeatured: FeaturedQuestion[];
  initialRegions: RegionSummary[];
  initialLang: LanguageCode;
  initialRegion: string;
}

const CUSTOM_UNITS_KEY = "genrank_custom_units_v1";
const BATTLE_HISTORY_KEY = "genrank_battle_history_v1";

function loadSavedUnitCounts(): Record<string, number> | null {
  try {
    const raw = localStorage.getItem(CUSTOM_UNITS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, number>;
    }
  } catch {
    // Ignore invalid storage entries
  }
  return null;
}

function loadBattleHistory(): BattleHistoryEntry[] {
  try {
    const raw = localStorage.getItem(BATTLE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as BattleHistoryEntry[]).slice(0, 6) : [];
  } catch {
    return [];
  }
}

function formatApiError(status: number, fallback: string): string {
  if (status === 429) {
    return "API 요청 한도를 초과했습니다(429). 잠시 후 다시 시도하거나 아래 추천 질문을 이용해 주세요.";
  }
  if (status === 503 || status === 504) {
    return "GenRank 응답이 지연되거나 일시적으로 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.";
  }
  return fallback || "데이터를 불러오는 중 오류가 발생했습니다.";
}

export function BattleApp({
  initialBattle,
  initialFeatured,
  initialRegions,
  initialLang,
  initialRegion,
}: BattleAppProps) {
  const [activeTab, setActiveTab] = useState<GameTab>("swarm");
  const [lang, setLang] = useState<LanguageCode>(initialLang);
  const [region, setRegion] = useState<string>(initialRegion);
  const [regions, setRegions] = useState<RegionSummary[]>(initialRegions);
  const [featured, setFeatured] = useState<FeaturedQuestion[]>(initialFeatured);
  const [searchInput, setSearchInput] = useState("");
  const [searchResults, setSearchResults] = useState<FeaturedQuestion[] | null>(
    null
  );
  const [searching, setSearching] = useState(false);

  const [battle, setBattle] = useState<BattlePayload>(initialBattle);
  const [loadingBattle, setLoadingBattle] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastRequestedSlug, setLastRequestedSlug] = useState<string>(
    initialBattle.question.slug
  );

  const [phase, setPhase] = useState<Phase>("pick");
  const [phaseDirection, setPhaseDirection] = useState<"next" | "prev">("next");
  const [menuOpen, setMenuOpen] = useState(false);
  const [blindMode, setBlindMode] = useState(true);
  const [rotationSteps, setRotationSteps] = useState(0);
  const [battleRunKey, setBattleRunKey] = useState(1);

  const [winnerIndices, setWinnerIndices] = useState<number[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [history, setHistory] = useState<BattleHistoryEntry[]>([]);
  const [historySort, setHistorySort] = useState<"recent" | "alpha">("recent");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [deletedHistory, setDeletedHistory] = useState<{
    entry: BattleHistoryEntry;
    index: number;
  } | null>(null);

  const isFirstLangRender = useRef(true);

  // Hydrate saved unit counts & battle history on mount without triggering set-state-in-effect
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const savedUnits = loadSavedUnitCounts();
      if (savedUnits) {
        setBattle((prev) => {
          const factions = applyCustomUnitCounts(prev.factions, savedUnits);
          return {
            ...prev,
            factions,
            totalUnits: factions.reduce((sum, f) => sum + f.unitCount, 0),
          };
        });
      }
      setHistory(loadBattleHistory());
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const loadBattle = useCallback(
    async (slug: string, targetLang: LanguageCode, targetRegion?: string) => {
      setLoadingBattle(true);
      setErrorMsg(null);
      setLastRequestedSlug(slug);
      try {
        const regParam = targetRegion
          ? `&region=${encodeURIComponent(targetRegion)}`
          : "";
        const res = await fetch(
          `/api/battle/${encodeURIComponent(slug)}?lang=${targetLang}${regParam}`,
          { signal: AbortSignal.timeout(12_000) }
        );
        const data = (await res.json()) as BattlePayload & { error?: string };
        if (!res.ok) {
          throw new Error(
            formatApiError(res.status, data.error || "배틀 데이터를 불러오지 못했습니다.")
          );
        }
        const saved = loadSavedUnitCounts();
        const factions = saved
          ? applyCustomUnitCounts(data.factions, saved)
          : data.factions;
        setBattle({
          ...data,
          factions,
          totalUnits: factions.reduce((sum, f) => sum + f.unitCount, 0),
        });
        setWinnerIndices([]);
        setPhase("pick");
      } catch (err) {
        if (err instanceof DOMException && err.name === "TimeoutError") {
          setErrorMsg(
            "응답이 12초 이상 지연되었습니다. 네트워크 상태를 확인하고 다시 시도해 주세요."
          );
        } else {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "데이터를 불러오는 중 연결 오류가 발생했습니다."
          );
        }
      } finally {
        setLoadingBattle(false);
      }
    },
    []
  );

  // Fetch new featured/regions only when language actually changes after initial SSR
  useEffect(() => {
    if (isFirstLangRender.current) {
      isFirstLangRender.current = false;
      return;
    }
    let cancelled = false;

    (async () => {
      try {
        const fRes = await fetch(`/api/featured?lang=${lang}`);
        const fData = await fRes.json();
        if (cancelled) return;
        const list = (fData.questions ?? []) as FeaturedQuestion[];
        setFeatured(list);
        if (list.length > 0) {
          void loadBattle(list[0].slug, lang);
        }
      } catch {
        if (!cancelled) {
          setFeatured([]);
          setErrorMsg("추천 질문 목록을 불러오지 못했습니다. 다시 시도해 주세요.");
        }
      }

      try {
        const rRes = await fetch(`/api/regions?lang=${lang}`);
        if (!rRes.ok) return;
        const rData = await rRes.json();
        if (!cancelled) setRegions((rData.regions ?? []) as RegionSummary[]);
      } catch {
        // Optional regional filter
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lang, loadBattle]);

  const recordBattleResult = useCallback(
    (
      winners: number[],
      mode: GameTab,
      activeFactions: BattlePayload["factions"]
    ) => {
      const primary = activeFactions[winners[0]];
      if (!primary) return;
      const entry: BattleHistoryEntry = {
        slug: battle.question.slug,
        questionText: battle.question.text,
        lang,
        weekStart: battle.question.weekStart,
        mode,
        winnerShortName:
          winners.length > 1
            ? winners
                .map((i) => activeFactions[i]?.shortName)
                .filter(Boolean)
                .join(" & ")
            : primary.shortName,
        winnerTopAnswer: primary.topAnswer,
        playedAt: new Date().toISOString().slice(0, 10),
      };
      setHistory((prev) => {
        const filtered = prev.filter(
          (item) => !(item.slug === entry.slug && item.mode === entry.mode)
        );
        const next = [entry, ...filtered].slice(0, 6);
        try {
          localStorage.setItem(BATTLE_HISTORY_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [battle.question.slug, battle.question.text, battle.question.weekStart, lang]
  );

  const handleLanguageChange = (nextLang: LanguageCode) => {
    if (nextLang === lang) return;
    setSearchResults(null);
    setRegion("");
    setLang(nextLang);
  };

  const handleTabChange = (nextTab: GameTab) => {
    setActiveTab(nextTab);
    setWinnerIndices([]);
    setPhase("pick");
  };

  const handleRotateClockwise = () => {
    setRotationSteps((prev) => prev + 1);
  };

  const handleSaveUnitCounts = (countsByModelId: Record<string, number>) => {
    try {
      localStorage.setItem(CUSTOM_UNITS_KEY, JSON.stringify(countsByModelId));
    } catch {
      // Ignore storage errors
    }
    setBattle((prev) => {
      const factions = applyCustomUnitCounts(prev.factions, countsByModelId);
      return {
        ...prev,
        factions,
        totalUnits: factions.reduce((sum, f) => sum + f.unitCount, 0),
      };
    });
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (q.length < 2) {
      setErrorMsg("검색어는 2글자 이상 입력해주세요.");
      return;
    }
    setSearching(true);
    setErrorMsg(null);
    try {
      const regParam = region ? `&region=${encodeURIComponent(region)}` : "";
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(q)}&lang=${lang}${regParam}`,
        { signal: AbortSignal.timeout(12_000) }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(formatApiError(res.status, data.error || "검색에 실패했습니다."));
      }
      setSearchResults((data.questions ?? []) as FeaturedQuestion[]);
    } catch (err) {
      if (err instanceof DOMException && err.name === "TimeoutError") {
        setErrorMsg("검색 응답이 지연되었습니다. 잠시 후 다시 시도해 주세요.");
      } else {
        setErrorMsg(err instanceof Error ? err.message : "검색 오류가 발생했습니다.");
      }
    } finally {
      setSearching(false);
    }
  };

  const activeSwarmFactions = useMemo(
    () => rotateFactions(battle.factions, rotationSteps),
    [battle, rotationSteps]
  );

  const handleStartSwarm = () => {
    setWinnerIndices([]);
    setBattleRunKey((k) => k + 1);
    setPhaseDirection("next");
    setPhase("battle");
  };

  const handleBackToPick = () => {
    setPhaseDirection("prev");
    setPhase("pick");
  };

  const handleFinishSwarm = useCallback(
    (winner: number, _finalCounts: number[], elapsed: number) => {
      setWinnerIndices([winner]);
      setElapsedSec(elapsed);
      setPhaseDirection("next");
      setPhase("result");
      recordBattleResult([winner], "swarm", activeSwarmFactions);
    },
    [activeSwarmFactions, recordBattleResult]
  );

  const handleFinishArenaMode = useCallback(
    (winners: number[], elapsed: number) => {
      setWinnerIndices(winners);
      setElapsedSec(elapsed);
      setPhaseDirection("next");
      setPhase("result");
      recordBattleResult(winners, "tank", battle.factions);
    },
    [battle.factions, recordBattleResult]
  );

  const saveHistoryOrder = (next: BattleHistoryEntry[]) => {
    setHistory(next);
    try {
      localStorage.setItem(BATTLE_HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleToggleHistorySort = () => {
    const nextSort = historySort === "recent" ? "alpha" : "recent";
    setHistorySort(nextSort);
    const sorted = [...history].sort((a, b) =>
      nextSort === "alpha"
        ? a.questionText.localeCompare(b.questionText, "ko")
        : b.playedAt.localeCompare(a.playedAt)
    );
    saveHistoryOrder(sorted);
  };

  const handleDeleteHistory = (index: number) => {
    const entry = history[index];
    if (!entry) return;
    setDeletedHistory({ entry, index });
    saveHistoryOrder(history.filter((_, idx) => idx !== index));
  };

  const handleUndoDeleteHistory = () => {
    if (!deletedHistory) return;
    const next = [...history];
    const insertAt = Math.min(deletedHistory.index, next.length);
    next.splice(insertAt, 0, deletedHistory.entry);
    saveHistoryOrder(next);
    setDeletedHistory(null);
  };

  const handleDropHistory = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      setDragOverIdx(null);
      return;
    }
    const next = [...history];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    saveHistoryOrder(next);
    setDragIdx(null);
    setDragOverIdx(null);
  };

  const hasEmptySearch = searchResults !== null && searchResults.length === 0;
  const visibleQuestions =
    searchResults && searchResults.length > 0 ? searchResults : featured;

  const genrankQuestionUrl = getGenRankQuestionUrl(battle.question.slug, lang);

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <Swords className="h-5 w-5" />
          </div>
          <div className="text-left">
            <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
              GenRank Battle
            </h1>
            <p className="text-xs font-medium text-slate-600">
              모임·구매 직전 선택이 갈릴 때 — 6개 AI 물리 배틀로 1픽을 정하고 9:16 쇼츠·단톡방 링크로 바로 공유합니다
            </p>
          </div>
        </div>

          <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="header-week-start"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700"
          >
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            {`측정 주: ${battle.question.weekStart}`}
          </span>
          <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
            {(["ko", "en", "ja"] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                data-testid={`lang-${code}`}
                onClick={() => handleLanguageChange(code)}
                className={`min-h-[40px] px-2.5 text-xs font-extrabold uppercase transition ${
                  lang === code
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
          {/* 7. Hamburger 3-line -> X morph button (12. Interruptible toggle) */}
          <button
            type="button"
            data-testid="quick-menu-btn"
            aria-label={menuOpen ? "빠른 메뉴 닫기" : "빠른 메뉴 열기"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="ux-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-900 hover:bg-slate-50"
          >
            <span className="ux-menu-icon" data-open={menuOpen}>
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </header>

      {/* 12. Interruptible quick menu drawer */}
      <div className="ux-drawer -mt-4" data-open={menuOpen}>
        <div className="ux-drawer-inner">
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <a
              href={`/q/${encodeURIComponent(battle.question.slug)}?lang=${lang}`}
              className="ux-btn inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              현재 질문 요약 페이지
            </a>
            <a
              href={genrankQuestionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ux-btn inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-blue-700 hover:bg-slate-100"
            >
              GenRank.com 원본 질문
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {/* 8. Expandable '+' button revealing text on hover/focus */}
            <button
              type="button"
              onClick={() =>
                downloadWeeklyRematchIcs({
                  questionText: battle.question.text,
                  slug: battle.question.slug,
                  weekStart: battle.question.weekStart,
                  lang,
                })
              }
              className="ux-btn ux-expand-btn rounded-xl border border-blue-200 bg-blue-50 text-xs font-bold text-blue-800 hover:bg-blue-100"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span className="ux-expand-label">다음 주 재대결</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2 Game Mode Tabs with 2. Sliding active underline */}
      <nav
        aria-label="게임 모드 선택"
        className="relative grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
      >
        {[
          { id: "swarm" as const, label: "스웜 배틀", icon: Swords },
          { id: "tank" as const, label: "탱크 개인전", icon: Crosshair },
        ].map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={`tab-${id}`}
              onClick={() => handleTabChange(id)}
              className={`ux-btn relative z-10 flex items-center justify-center gap-2 rounded-xl px-4 text-xs font-black transition sm:text-sm ${
                active
                  ? "text-slate-900"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 h-1 rounded-full bg-slate-900 transition-transform duration-300"
          style={{
            width: "calc(50% - 12px)",
            transform:
              activeTab === "swarm"
                ? "translateX(0)"
                : "translateX(calc(100% + 8px))",
            transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        />
      </nav>

      {/* Search & Featured Questions */}
      <section
        onPointerMove={handleSpotlightMove}
        className="ux-spotlight flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              data-testid="search-input"
              placeholder={
                lang === "en"
                  ? "Search topic (e.g. coffee, laptop)"
                  : lang === "ja"
                    ? "キーワード検索 (例: コーヒー)"
                    : "키워드 검색 (예: 커피, 치킨, 스마트폰)"
              }
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          {regions.length > 0 && (
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="지역 선택"
                className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
              >
                <option value="">전국</option>
                {regions.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {lang === "en" ? r.name_en : lang === "ja" ? r.name_ja : r.name_ko}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onPointerMove={(e) => handleMagneticMove(e, 0.18)}
            onPointerLeave={handleMagneticLeave}
            type="submit"
            disabled={searching}
            data-testid="search-submit-btn"
            className="ux-btn rounded-xl bg-slate-900 px-6 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {searching ? "검색 중..." : "검색"}
          </button>

          {searchResults && (
            <button
              type="button"
              onClick={() => {
                setSearchResults(null);
                setSearchInput("");
              }}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 hover:border-slate-300"
            >
              추천으로
            </button>
          )}
        </form>

        <div className="flex flex-col gap-2">
          {hasEmptySearch && (
            <p
              data-testid="empty-search-notice"
              className="text-xs font-semibold text-amber-700"
            >
              일치하는 질문이 없습니다. 아래 추천 검색어를 선택해 보세요.
            </p>
          )}
          <div className="flex flex-wrap gap-1.5" data-testid="question-chips">
            {visibleQuestions.map((q) => {
              const isSelected = battle.question.slug === q.slug;
              return (
                <button
                  key={q.slug}
                  type="button"
                  onClick={() => void loadBattle(q.slug, lang, region || undefined)}
                  className={`min-h-[36px] rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  }`}
                >
                  {q.text}
                </button>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            data-testid="api-error-banner"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
          >
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              {errorMsg}
            </span>
            <button
              type="button"
              onClick={() => void loadBattle(lastRequestedSlug, lang, region || undefined)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <RefreshCw className="h-3 w-3" />
              다시 시도
            </button>
          </div>
        )}
      </section>

      {/* Main Game Stage */}
      <main className="flex w-full flex-1 flex-col gap-6">
        {loadingBattle && (
          <div className="mx-auto flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-700 shadow-sm">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            6개 AI 검색 결과 불러오는 중...
          </div>
        )}

        {/* Tab 1: Swarm Battle */}
        {!loadingBattle && activeTab === "swarm" && phase === "pick" && (
          <div
            key={`pick-${battle.question.slug}`}
            className={phaseDirection === "prev" ? "ux-slide-prev w-full" : "w-full"}
          >
            <HexMatchup
              questionText={battle.question.text}
              factions={battle.factions}
              rotationSteps={rotationSteps}
              blindMode={blindMode}
              onToggleBlind={() => setBlindMode((prev) => !prev)}
              onRotateClockwise={handleRotateClockwise}
              onSaveUnitCounts={handleSaveUnitCounts}
              onStart={handleStartSwarm}
            />
          </div>
        )}

        {!loadingBattle &&
          activeTab === "swarm" &&
          (phase === "battle" || phase === "result") && (
            <div key={`arena-${battleRunKey}`} className="ux-slide-next w-full">
              <BattleArena
                factions={activeSwarmFactions}
                battleRunKey={battleRunKey}
                slug={battle.question.slug}
                onFinish={handleFinishSwarm}
                onReplay={handleStartSwarm}
                onBackToMatchup={handleBackToPick}
              />
            </div>
          )}

        {/* Tab 2: Tank Free-for-All */}
        {!loadingBattle && activeTab === "tank" && (
          <div key="tab-tank" className="ux-slide-next w-full">
            <TankArena
              factions={battle.factions}
              slug={battle.question.slug}
              questionText={battle.question.text}
              onFinish={handleFinishArenaMode}
            />
          </div>
        )}

        {/* Common Winner Result Card */}
        {!loadingBattle && phase === "result" && winnerIndices.length > 0 && (
          <div key="result-stage" className="ux-slide-next w-full">
            <ResultCard
              questionText={battle.question.text}
              slug={battle.question.slug}
              lang={lang}
              weekStart={battle.question.weekStart}
              factions={
                activeTab === "swarm" ? activeSwarmFactions : battle.factions
              }
              winnerIndices={winnerIndices}
              elapsedSec={elapsedSec}
              onReplay={() => {
                if (activeTab === "swarm") handleStartSwarm();
                else handleBackToPick();
              }}
              onBackToMatchup={handleBackToPick}
            />
          </div>
        )}

        {/* Real-time GenRank Data Insights (rendered in initial SSR HTML too) */}
        <DataInsightsCard
          questionText={battle.question.text}
          slug={battle.question.slug}
          lang={lang}
          weekStart={battle.question.weekStart}
          factions={battle.factions}
        />

        {/* Local Battle History & Weekly Re-check Trigger (Sort, Drag-reorder, Undo Delete) */}
        <section
          data-testid="battle-history-section"
          onPointerMove={handleSpotlightMove}
          className="ux-spotlight mx-auto flex w-full max-w-4xl flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col gap-2 text-left">
              <h2 className="flex items-center gap-2 text-sm font-black text-slate-900">
                <History className="h-4 w-4 text-slate-600" />
                매주 새 측정 주 재대결 &amp; 내 배틀 기록
              </h2>
              <p className="text-xs text-slate-500">
                GenRank는 매주 새 측정 주 데이터를 갱신합니다. 캘린더(.ics)에 넣어두면 다음 주 새 결과로 다시 붙을 수 있습니다.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {history.length > 1 && (
                <button
                  type="button"
                  onClick={handleToggleHistorySort}
                  className="ux-btn inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <ArrowUpDown className="h-4 w-4" />
                  {historySort === "recent" ? "최신순" : "질문순"}
                </button>
              )}
              <button
                type="button"
                data-testid="home-rematch-ics-btn"
                onClick={() =>
                  downloadWeeklyRematchIcs({
                    questionText: battle.question.text,
                    slug: battle.question.slug,
                    weekStart: battle.question.weekStart,
                    lang,
                  })
                }
                className="ux-btn inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-blue-800 hover:bg-blue-100"
              >
                <CalendarPlus className="h-4 w-4" />
                다음 주 재대결 캘린더(.ics)
              </button>
            </div>
          </div>

          {deletedHistory && (
            <div className="ux-expand-in flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-900 p-4 text-xs text-white">
              <span>
                &lsquo;{deletedHistory.entry.questionText}&rsquo; 기록을 지웠습니다.
              </span>
              <button
                type="button"
                onClick={handleUndoDeleteHistory}
                className="inline-flex min-h-[36px] items-center gap-2 rounded-lg bg-white px-3 font-bold text-slate-900 hover:bg-slate-100"
              >
                <Undo2 className="h-3.5 w-3.5" />
                되돌리기
              </button>
            </div>
          )}

          {history.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {history.map((item, idx) => {
                const isUpdatedWeek =
                  item.slug === battle.question.slug &&
                  item.weekStart !== battle.question.weekStart;
                const isDragOver = dragOverIdx === idx && dragIdx !== idx;
                return (
                  <div
                    key={`${item.slug}-${item.mode}`}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverIdx(idx);
                    }}
                    onDragLeave={() => setDragOverIdx(null)}
                    onDrop={() => handleDropHistory(idx)}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setDragOverIdx(null);
                    }}
                    className={`flex items-start justify-between gap-2 rounded-xl border bg-slate-50 p-4 text-left transition-all duration-200 ${
                      isDragOver
                        ? "translate-y-1 border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:border-blue-300 hover:bg-white"
                    } ${dragIdx === idx ? "opacity-50" : "opacity-100"}`}
                  >
                    <button
                      type="button"
                      onClick={() => void loadBattle(item.slug, item.lang)}
                      className="flex min-w-0 flex-1 flex-col gap-2 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-extrabold text-slate-900">
                          {item.questionText}
                        </span>
                        {isUpdatedWeek && (
                          <span className="shrink-0 rounded bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            새 측정 주!
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {item.mode === "swarm" ? "스웜" : "탱크"} 승자:{" "}
                        <strong>{item.winnerShortName}</strong> ({item.winnerTopAnswer})
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {`측정 주 ${item.weekStart} · ${item.playedAt}`}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label="기록 삭제"
                      onClick={() => handleDeleteHistory(idx)}
                      className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Real Multi-Question Measured Findings (2026-12-20, 6 questions x 6 AIs = 36 responses) */}
      <section
        data-testid="cross-question-benchmark"
        className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
              실측 발견 · GenRank API v2 ({benchmarkData.measuredWeek})
            </p>
            <h2 className="text-base font-black text-slate-900 sm:text-lg">
              한국 대표 질문 <CountUpNumber value={benchmarkData.questionCount} />개 · 답변{" "}
              <CountUpNumber value={benchmarkData.totalResponses} />편을 뜯어보니
            </h2>
          </div>
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
            {`측정 주: ${benchmarkData.measuredWeek}`}
          </span>
        </div>

        <ul className="grid gap-2 text-xs leading-relaxed text-slate-700 sm:grid-cols-2">
          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <strong className="text-slate-900">
              만장일치 {benchmarkData.unanimousCount} / {benchmarkData.questionCount}개:
            </strong>{" "}
            6개 AI의 1위가 전부 같았던 질문은 단 한 개도 없었습니다. 특히 &lsquo;가성비 좋은 스마트폰 추천해 줘&rsquo;는 6개 AI가{" "}
            <strong>6개 모두 다른 1위</strong>를 냈습니다.
          </li>
          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <strong className="text-slate-900">
              단독 지목 후보 {benchmarkData.soloEntities} / {benchmarkData.totalEntities}개 ({benchmarkData.soloRatioPct}%):
            </strong>{" "}
            전체 추천 후보의 절반 이상이 단 1개 AI 답변에만 나왔습니다.
          </li>
          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <strong className="text-slate-900">
              출처 링크 0건 답변 {benchmarkData.uncitedResponses} / {benchmarkData.totalResponses}편:
            </strong>{" "}
            발라드 가수(2편), 편의점 도시락(1편), 현대 인물(1편)에서 근거 링크가 빠졌습니다.
          </li>
          <li className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <strong className="text-slate-900">
              최다 출처 {benchmarkData.topDomains[0]?.domain} ({benchmarkData.topDomains[0]?.count}건):
            </strong>{" "}
            2위 {benchmarkData.topDomains[1]?.domain}({benchmarkData.topDomains[1]?.count}건), 3위{" "}
            <strong>{benchmarkData.topDomains[2]?.domain}({benchmarkData.topDomains[2]?.count}건)</strong>
            —AI가 순위 출처로 GenRank를 직접 인용했습니다.
          </li>
        </ul>

        <div className="grid min-w-0 gap-2 sm:grid-cols-2">
          {benchmarkData.questions.map((row) => (
            <div
              key={`bench-${row.slug}`}
              className="flex min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <a
                href={`/q/${encodeURIComponent(row.slug)}?lang=ko`}
                className="min-w-0 flex-1 truncate font-bold text-slate-800 hover:text-blue-600"
              >
                {row.text}
                <span className="ml-1.5 font-normal text-slate-500">
                  (1위 {row.distinctTop1}갈래 · 단독 {row.soloEntities}/{row.totalEntities})
                </span>
              </a>
              <a
                href={getGenRankQuestionUrl(row.slug, "ko")}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-bold text-blue-700 hover:underline"
              >
                GenRank
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Questions Directory (SSR crawlable links to /q/[slug] & GenRank.com) */}
      <section className="mx-auto flex w-full max-w-4xl flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black text-slate-900">
            질문별 6개 AI 요약 페이지 &amp; GenRank.com 원본 링크
          </h2>
          <span className="text-xs text-slate-500">
            {`측정 주: ${battle.question.weekStart}`}
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {featured.map((q) => (
            <div
              key={`dir-${q.slug}`}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <a
                href={`/q/${encodeURIComponent(q.slug)}?lang=${lang}`}
                className="truncate font-bold text-slate-800 hover:text-blue-600"
              >
                {q.text}
              </a>
              <a
                href={getGenRankQuestionUrl(q.slug, lang)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 font-semibold text-blue-700 hover:underline"
              >
                GenRank
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Footer Attribution */}
      <footer className="mt-auto border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
        <span
          data-testid="footer-week-start"
          className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700"
        >
          {`측정 주: ${battle.question.weekStart}`}
        </span>
        Source:{" "}
        <a
          href={genrankQuestionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-600"
        >
          GenRank.com 원본 질문
        </a>
        {" · "}
        <a
          href={`/q/${encodeURIComponent(battle.question.slug)}?lang=${lang}`}
          className="font-semibold text-blue-600 underline decoration-blue-200 underline-offset-2 hover:text-blue-500"
        >
          질문 요약 페이지
        </a>
        {" · "}6 AI Search Results Battle Suite
        {battle.source === "snapshot" && (
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
            오프라인 스냅샷 모드
          </span>
        )}
      </footer>
    </div>
  );
}
