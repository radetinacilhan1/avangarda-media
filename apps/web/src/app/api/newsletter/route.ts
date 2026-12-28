import { NextResponse } from "next/server";
import { checkRateLimit, sanitizeEmailInput, sanitizeLangInput } from "@/lib/security";

export async function POST(req: Request) {
  const fail = (status: number) => NextResponse.json({ ok:false },{ status });
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415);
  if (!checkRateLimit(req,{ bucket:"newsletter", max:5, windowMs:600_000 }).allowed) return fail(429);
  const body = await req.json().catch(() => null);
  const email = sanitizeEmailInput(body?.email,254);
  if (!email || body.email !== email) return fail(400);

  // Optional server-only double opt-in adapter. Never store or log subscriber addresses.
  const endpoint = process.env.NEWSLETTER_SUBSCRIBE_URL;
  if (!endpoint?.startsWith("https://")) return fail(503);
  try {
    const response = await fetch(endpoint, {
      method:"POST", headers:{"Content-Type":"application/json"}, redirect:"error",
      signal:AbortSignal.timeout(7000), cache:"no-store",
      body: JSON.stringify({email,lang:sanitizeLangInput(body.lang)})
    });
    if (!response.ok || (await response.json())?.ok !== true) return fail(502);
    return NextResponse.json({ok:true});
  } catch {
    return fail(502);
  }
}
