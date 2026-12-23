import { NextRequest, NextResponse } from "next/server";
import { GenRankApiError, getBattleBySlug, isValidLanguage } from "@/lib/genrank";

export const runtime = "edge";

const SLUG_RE = /^[a-zA-Z0-9\uAC00-\uD7A3_-]+$/;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const decodedSlug = decodeURIComponent(slug).trim();
  const rawLang = request.nextUrl.searchParams.get("lang") ?? "ko";
  const region = (request.nextUrl.searchParams.get("region") ?? "").trim() || undefined;

  if (!isValidLanguage(rawLang)) {
    return NextResponse.json(
      { error: "Invalid language. Use ko, en, or ja.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  if (!decodedSlug || !SLUG_RE.test(decodedSlug)) {
    return NextResponse.json(
      { error: "Invalid question slug.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  try {
    const battle = await getBattleBySlug(decodedSlug, rawLang, region);
    return NextResponse.json(battle);
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to build battle data.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
