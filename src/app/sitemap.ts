import type { MetadataRoute } from "next";
import { getFeaturedQuestions } from "@/lib/genrank";
import type { LanguageCode } from "@/lib/genrank-types";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://genrank-battle.pages.dev";
  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  for (const lang of ["ko", "en", "ja"] as LanguageCode[]) {
    for (const q of getFeaturedQuestions(lang)) {
      entries.push({
        url: `${baseUrl}/q/${encodeURIComponent(q.slug)}?lang=${lang}`,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  return entries;
}
