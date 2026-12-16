import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { expireStaleHolds } from "@/modules/bookings/holds";

function verifyBearer(authHeader: string | null): boolean {
  if (!authHeader || !authHeader.startsWith("Bearer ")) return false;
  const candidate = Buffer.from(authHeader.slice("Bearer ".length), "utf8");
  const expected = Buffer.from(env.CRON_SECRET, "utf8");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

async function handleExpireHolds(request: Request) {
  if (!verifyBearer(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await expireStaleHolds();
  return NextResponse.json(result);
}

/** Vercel Cron invokes scheduled routes via GET with Authorization: Bearer <CRON_SECRET>. */
export async function GET(request: Request) {
  return handleExpireHolds(request);
}

export async function POST(request: Request) {
  return handleExpireHolds(request);
}
