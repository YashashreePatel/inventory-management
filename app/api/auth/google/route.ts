import { NextResponse } from "next/server";
import { google } from "googleapis";
import crypto from "node:crypto";

export async function GET() {
  const missing = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"].filter((key) => !process.env[key]);
  if (missing.length > 0) {
    return NextResponse.json(
      { error: `Missing environment variables: ${missing.join(", ")}` },
      { status: 500 },
    );
  }

  const state = crypto.randomBytes(24).toString("hex");
  const client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/auth/google/callback");
  const url = client.generateAuthUrl({ access_type: "offline", prompt: "consent", scope: ["openid", "email", "profile", "https://www.googleapis.com/auth/spreadsheets"] , state });
  const response = NextResponse.redirect(url);
  response.cookies.set("google_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/" });
  return response;
}
