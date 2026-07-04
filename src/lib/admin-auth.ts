import crypto from "crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "lin_crystal_admin";

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || "";
}

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || "";
}

export function buildAdminToken() {
  const secret = getSessionSecret();
  const password = getAdminPassword();

  if (!secret || !password) {
    throw new Error("Missing ADMIN_PASSWORD or ADMIN_SESSION_SECRET.");
  }

  return crypto.createHmac("sha256", secret).update(`admin:${password}`).digest("hex");
}

export function isValidAdminPassword(password: string) {
  const configuredPassword = getAdminPassword();
  return Boolean(configuredPassword) && password === configuredPassword;
}

export function isAdminRequest(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return false;

  try {
    const expected = buildAdminToken();
    const tokenBuffer = Buffer.from(token, "hex");
    const expectedBuffer = Buffer.from(expected, "hex");

    return (
      tokenBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(tokenBuffer, expectedBuffer)
    );
  } catch {
    return false;
  }
}

export function unauthorized() {
  return NextResponse.json({ error: "Admin login required." }, { status: 401 });
}

export function withAdminCookie(response: NextResponse) {
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: buildAdminToken(),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}

export function clearAdminCookie(response: NextResponse) {
  response.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
