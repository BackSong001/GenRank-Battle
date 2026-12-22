"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, MapPin, Search, Swords } from "lucide-react";
import { BattleArena } from "@/components/BattleArena";
import { HexMatchup } from "@/components/HexMatchup";
import { ResultCard } from "@/components/ResultCard";
import type {
  BattlePayload,
  FeaturedQuestion,
  LanguageCode,
  RegionSummary,
} from "@/lib/genrank-types";

type Phase = "pick" | "battle" | "result";

export default function HomePage() {
  const [lang, setLang] = useState<LanguageCode>("ko");
  const [region, setRegion] = useState<string>("");
  const [regions, setRegions] = useState<RegionSummary[]>([]);
  const [featured, setFeatured] = useState<FeaturedQuestion[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchResults, setSearchResults] = useState<FeaturedQuestion[] | null>(
    null
  );
  const [searching, setSearching] = useState(false);

  const [battle, setBattle] = useState<BattlePayload | null>(null);
  const [loadingBattle, setLoadingBattle] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [phase, setPhase] = useState<Phase>("pick");
  const [blindMode, setBlindMode] = useState(true);
  const [battleRunKey, setBattleRunKey] = useState(1);

  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const loadBattle = useCallback(
    async (slug: string, targetLang: LanguageCode, targetRegion?: string) => {
      setLoadingBattle(true);
      setErrorMsg(null);
      try {
        const regParam = targetRegion
          ? `&region=${encodeURIComponent(targetRegion)}`
          : "";
        const res = await fetch(
          `/api/battle/${encodeURIComponent(slug)}?lang=${targetLang}${regParam}`
        );
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "배틀 데이터를 불러오지 못했습니다.");
        }
        setBattle(data as BattlePayload);
        setWinnerIndex(null);
        setPhase("pick");
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "데이터를 불러오는 중 오류가 발생했습니다."
        );
      } finally {
        setLoadingBattle(false);
      }
    },
    []
  );

  // Load featured questions & regions whenever language changes
  useEffect(() => {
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
        if (!cancelled) setFeatured([]);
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

  const handleLanguageChange = (nextLang: LanguageCode) => {
    if (nextLang === lang) return;
    setSearchResults(null);
    setRegion("");
    setLang(nextLang);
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
        `/api/search?q=${encodeURIComponent(q)}&lang=${lang}${regParam}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "검색에 실패했습니다.");
      setSearchResults((data.questions ?? []) as FeaturedQuestion[]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "검색 오류가 발생했습니다.");
    } finally {
      setSearching(false);
    }
  };

  const handleStartBattle = () => {
    setWinnerIndex(null);
    setBattleRunKey((k) => k + 1);
    setPhase("battle");
  };

  const handleFinishBattle = useCallback(
    (winner: number, _finalCounts: number[], elapsed: number) => {
      setWinnerIndex(winner);
      setElapsedSec(elapsed);
      setPhase("result");
    },
    []
  );

  const hasEmptySearch = searchResults !== null && searchResults.length === 0;
  const visibleQuestions =
    searchResults && searchResults.length > 0 ? searchResults : featured;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-5 px-3 py-5 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <Swords className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900">
              GenRank Battle
            </h1>
            <p className="text-xs text-slate-500">
              6개 AI 검색 결과, 최후에 남는 1팀이 정답!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
            {(["ko", "en", "ja"] as LanguageCode[]).map((code) => (
              <button
                key={code}
                type="button"
                data-testid={`lang-${code}`}
                onClick={() => handleLanguageChange(code)}
                className={`px-2.5 py-1 text-xs font-extrabold uppercase transition ${
                  lang === code
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Search & Featured Questions */}
      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          {regions.length > 0 && (
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                aria-label="지역 선택"
                className="h-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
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
            type="submit"
            disabled={searching}
            data-testid="search-submit-btn"
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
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
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 hover:border-slate-300"
            >
              추천으로
            </button>
          )}
        </form>

        <div className="flex flex-col gap-2">
          {hasEmptySearch && (
            <p className="text-xs font-medium text-slate-500">
              일치하는 질문이 없습니다. 아래 추천 검색어를 선택해 보세요.
            </p>
          )}
          <div className="flex flex-wrap gap-1.5" data-testid="question-chips">
            {visibleQuestions.map((q) => {
              const isSelected = battle?.question.slug === q.slug;
              return (
                <button
                  key={q.slug}
                  type="button"
                  onClick={() => void loadBattle(q.slug, lang, region || undefined)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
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
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {errorMsg}
          </p>
        )}
      </section>

      {/* Main Game Stage */}
      <main className="flex flex-1 flex-col items-center justify-center gap-4">
        {loadingBattle && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-bold text-slate-700 shadow-sm">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
            6개 AI 검색 결과 불러오는 중...
          </div>
        )}

        {!loadingBattle && battle && phase === "pick" && (
          <HexMatchup
            questionText={battle.question.text}
            factions={battle.factions}
            blindMode={blindMode}
            onToggleBlind={() => setBlindMode((prev) => !prev)}
            onStart={handleStartBattle}
          />
        )}

        {!loadingBattle && battle && (phase === "battle" || phase === "result") && (
          <BattleArena
            factions={battle.factions}
            battleRunKey={battleRunKey}
            slug={battle.question.slug}
            onFinish={handleFinishBattle}
            onReplay={handleStartBattle}
            onBackToMatchup={() => setPhase("pick")}
          />
        )}

        {!loadingBattle &&
          battle &&
          phase === "result" &&
          winnerIndex !== null && (
            <ResultCard
              questionText={battle.question.text}
              factions={battle.factions}
              winnerIndex={winnerIndex}
              elapsedSec={elapsedSec}
              onReplay={handleStartBattle}
              onBackToMatchup={() => setPhase("pick")}
            />
          )}
      </main>

      {/* Footer Attribution */}
      <footer className="mt-auto border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
        Source:{" "}
        <a
          href="https://www.genrank.com"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-600"
        >
          GenRank.com
        </a>{" "}
        · 6 AI Search Results Swarm Battle
        {battle?.source === "snapshot" && (
          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
            오프라인 스냅샷 모드
          </span>
        )}
      </footer>
    </div>
  );
}
