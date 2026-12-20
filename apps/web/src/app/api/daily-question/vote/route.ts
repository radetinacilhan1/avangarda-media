import { NextResponse } from "next/server";

import { confirmedCounts } from "@/lib/daily-question";
import { checkRateLimit, sanitizeVoteAnswer } from "@/lib/security";

const STRAPI_URL = (
  process.env.STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  (process.env.NODE_ENV === "development" ? "http://localhost:1337" : "")
).replace(/\/$/, "");

// The homepage may be cached. Opening results or returning after a vote
// refreshes the current round without forwarding the rest of the CMS record.
export async function GET() {
  if (!STRAPI_URL) return NextResponse.json({ data: null }, { status: 503 });

  try {
    const response = await fetch(`${STRAPI_URL}/api/daily-question`, { cache: "no-store" });
    if (!response.ok) return NextResponse.json({ data: null }, { status: response.status });
    const { data } = await response.json();
    const counts = confirmedCounts(data, { voteRound: data?.voteRound });
    if (!counts || !Number.isSafeInteger(data.id) || !Number.isSafeInteger(data.voteRound) || data.isActive === false) {
      return NextResponse.json({ data: null }, { status: 404 });
    }
    return NextResponse.json(
      { data: { id: data.id, voteRound: data.voteRound, ...counts } },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ data: null }, { status: 502 });
  }
}

export async function POST(req: Request) {
  const rateLimit = checkRateLimit(req, {
    bucket: "api-daily-question-vote",
    max: 40,
    windowMs: 10 * 60_000,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many votes right now." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  if (!STRAPI_URL) {
    return NextResponse.json(
      {
        error: "CMS unavailable"
      },
      {
        status: 503
      }
    );
  }

  try {
    const payload = await req.json();
    const answer = sanitizeVoteAnswer(payload?.answer);

    if (!answer) {
      return NextResponse.json(
        { error: "Invalid vote." },
        { status: 400 }
      );
    }

    const res = await fetch(`${STRAPI_URL}/api/daily-question/vote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        answer
      }),
      cache: "no-store"
    });

    const data = await res.json().catch(() => ({}));

    return NextResponse.json(data, {
      status: res.status
    });
  } catch {
    return NextResponse.json(
      {
        error: "Vote request failed"
      },
      {
        status: 500
      }
    );
  }
}
