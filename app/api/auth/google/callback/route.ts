import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { isActiveTeamEmail } from "../../../_lib/team-access";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = request.cookies.get("google_oauth_state")?.value;
  if (!code || !state || !expectedState || state !== expectedState) return NextResponse.json({ error: "Invalid Google sign-in request." }, { status: 400 });
  const client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/auth/google/callback");
  const { tokens } = await client.getToken(code);
  if (!tokens.refresh_token) return NextResponse.json({ error: "Google did not return a refresh token. Try signing in again." }, { status: 400 });
  client.setCredentials(tokens);
  const oauth2 = google.oauth2({ version: "v2", auth: client });
  const profile = await oauth2.userinfo.get();
  const email = profile.data.email?.trim().toLowerCase() || "";
  const redirectToLogin = (reason: string) => {
    const destination = new URL("/", request.url);
    destination.searchParams.set("authError", reason);
    const denied = NextResponse.redirect(destination);
    denied.cookies.delete("google_refresh_token");
    denied.cookies.delete("google_user_name");
    denied.cookies.delete("google_user_email");
    denied.cookies.delete("google_oauth_state");
    return denied;
  };
  if (!process.env.GOOGLE_SHEET_ID || !email) return redirectToLogin("team-not-ready");
  try {
    const sheets = google.sheets({ version: "v4", auth: client });
    if (!await isActiveTeamEmail(sheets, process.env.GOOGLE_SHEET_ID, email)) return redirectToLogin("not-allowed");
  } catch {
    return redirectToLogin("team-unavailable");
  }
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set("google_refresh_token", tokens.refresh_token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
  response.cookies.set("google_user_name", profile.data.name || profile.data.email?.split("@")[0] || "Kitchen manager", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
  response.cookies.set("google_user_email", email, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
  response.cookies.delete("google_oauth_state");
  return response;
}
