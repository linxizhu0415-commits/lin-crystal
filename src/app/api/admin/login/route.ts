import { NextResponse } from "next/server";
import { isValidAdminPassword, withAdminCookie } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  const password = body?.password || "";

  if (!isValidAdminPassword(password)) {
    return NextResponse.json({ error: "Invalid password." }, { status: 401 });
  }

  return withAdminCookie(NextResponse.json({ ok: true }));
}
