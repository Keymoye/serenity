import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET() {
  const origin = "http://127.0.0.1:3000";
  const response = NextResponse.redirect(new URL("/dashboard", origin));
  const cookieStore = await cookies();
  let threw: string | null = null;
  try {
    cookieStore.set("sb-test-auth-token", "fake-value", {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      maxAge: 1000,
    });
    response.cookies.set("sb-test-auth-token", "fake-value", {
      path: "/",
      sameSite: "lax",
      httpOnly: false,
      maxAge: 1000,
    });
  } catch (e: any) {
    threw = e?.message ?? String(e);
  }
  // Echo diagnostics as headers so we can inspect them
  response.headers.set("x-diag-threw", threw ?? "none");
  return response;
}
