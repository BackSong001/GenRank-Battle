import { NextRequest, NextResponse } from "next/server";
import { GenRankApiError, getRegions, isValidLanguage } from "@/lib/genrank";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const rawLang = request.nextUrl.searchParams.get("lang") ?? "ko";
  if (!isValidLanguage(rawLang)) {
    return NextResponse.json(
      { error: "Invalid language. Use ko, en, or ja.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  try {
    const regions = await getRegions(rawLang);
    return NextResponse.json({ language: rawLang, regions });
  } catch (err) {
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Failed to load regions.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
