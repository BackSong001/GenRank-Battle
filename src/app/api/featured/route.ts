import { NextRequest, NextResponse } from "next/server";
import { getFeaturedQuestions, isValidLanguage } from "@/lib/genrank";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const rawLang = request.nextUrl.searchParams.get("lang") ?? "ko";
  if (!isValidLanguage(rawLang)) {
    return NextResponse.json(
      { error: "Invalid language. Use ko, en, or ja.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  return NextResponse.json({
    language: rawLang,
    questions: getFeaturedQuestions(rawLang),
  });
}
