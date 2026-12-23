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

  const [initialBattle, initialRegions] = await Promise.all([
    getBattleBySlug(initialSlug, lang, region || undefined).catch(() =>
      getBattleBySlug(
        featured[0]?.slug || "restaurant-brands-best-general",
        lang
      )
    ),
    getRegions(lang).catch(() => []),
  ]);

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
