import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth/session";
import { REF_COOKIE_NAME } from "@/lib/affiliate/tracking";

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: "লগআউট সফল হয়েছে",
  });

  response.cookies.set(AUTH_COOKIE_NAME, "", {
    httpOnly: true,
    expires: new Date(0),
    path: "/",
  });

  // Clear attribution cookie on explicit logout so a new account session starts clean
  response.cookies.set(REF_COOKIE_NAME, "", {
    httpOnly: true,
    expires: new Date(0),
    path: "/",
  });

  return response;
}
