import Link from "next/link";
import { BattleApp } from "@/components/BattleApp";
import {
  getBattleBySlug,
  getFeaturedQuestions,
  getRegions,
  isValidLanguage,
} from "@/lib/genrank";
import type { LanguageCode } from "@/lib/genrank-types";

export const runtime = "edge";

interface HomeProps {
  searchParams: Promise<{ q?: string; lang?: string; region?: string }>;
}

export default async function HomePage({ searchParams }: HomeProps) {
  const sp = await searchParams;
  const lang: LanguageCode = isValidLanguage(sp.lang ?? null)
    ? (sp.lang as LanguageCode)
    : "ko";
  const region = sp.region?.trim() || "";
  const featured = getFeaturedQuestions(lang);
  const initialSlug =
    sp.q?.trim() || featured[0]?.slug || "restaurant-brands-best-general";

  let initialBattle;
  try {
    initialBattle = await getBattleBySlug(initialSlug, lang, region || undefined);
  } catch {
    try {
      initialBattle = await getBattleBySlug(
        featured[0]?.slug || "restaurant-brands-best-general",
        lang
      );
    } catch {
      return (
        <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-3 px-4 text-center">
          <div
            role="alert"
            data-testid="ssr-error-fallback"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900"
          >
            <h1 className="text-lg font-black">GenRank 데이터를 불러오지 못했습니다</h1>
            <p className="mt-2 text-sm">
              API 응답 지연, 한도 초과 또는 일시적 연결 오류입니다. 잠시 후 다시 시도해 주세요.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white"
            >
              다시 시도
            </Link>
          </div>
        </main>
      );
    }
  }

  if (!initialBattle || initialBattle.factions.length === 0) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-3 px-4 text-center">
        <div
          data-testid="ssr-empty-fallback"
          className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-800 shadow-sm"
        >
          <h1 className="text-lg font-black">표시할 AI 답변이 없습니다</h1>
          <p className="mt-2 text-sm text-slate-600">
            선택한 질문의 빈 결과이거나 측정 데이터가 준비되지 않았습니다.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white"
          >
            기본 추천 질문으로 돌아가기
          </Link>
        </div>
      </main>
    );
  }

  const initialRegions = await getRegions(lang).catch(() => []);

  return (
    <BattleApp
      initialBattle={initialBattle}
      initialFeatured={featured}
      initialRegions={initialRegions}
      initialLang={lang}
      initialRegion={region}
    />
  );
}
