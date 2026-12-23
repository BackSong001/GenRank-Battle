import { NextRequest, NextResponse } from "next/server";
import { GenRankApiError, isValidLanguage, searchQuestions } from "@/lib/genrank";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const rawLang = request.nextUrl.searchParams.get("lang") ?? "ko";
  const region = (request.nextUrl.searchParams.get("region") ?? "").trim() || undefined;

  if (!isValidLanguage(rawLang)) {
    return NextResponse.json(
      { error: "Invalid language. Use ko, en, or ja.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  if (q.length < 2 || q.length > 100) {
    return NextResponse.json(
      { error: "Search query must be between 2 and 100 characters.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  try {
    const questions = await searchQuestions(q, rawLang, region);
    return NextResponse.json({ language: rawLang, query: q, questions });
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Search failed.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
