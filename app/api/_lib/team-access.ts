import { NextRequest } from "next/server";
import { google } from "googleapis";

const primaryManagerEmail = "yashashreepatel@gmail.com";

function oauthClientForRequest(request: NextRequest) {
  const refreshToken = request.cookies.get("google_refresh_token")?.value;
  if (!refreshToken) return null;
  const auth = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URI || "http://localhost:3000/api/auth/google/callback");
  auth.setCredentials({ refresh_token: refreshToken });
  return auth;
}

export function sheetsClientForRequest(request: NextRequest) {
  const auth = oauthClientForRequest(request);
  if (!auth) return null;
  return google.sheets({ version: "v4", auth });
}

export async function googleEmailForRequest(request: NextRequest) {
  const auth = oauthClientForRequest(request);
  if (!auth) return null;
  const profile = await google.oauth2({ version: "v2", auth }).userinfo.get();
  return profile.data.email?.trim().toLowerCase() || null;
}

export async function getTeamAccess(sheets: ReturnType<typeof google.sheets>, spreadsheetId: string, email: string) {
  if (!email.trim()) return { active: false, role: "" };
  const result = await sheets.spreadsheets.values.get({ spreadsheetId, range: "Team!A1:Z" });
  const [headers = [], ...rows] = result.data.values || [];
  const emailColumn = headers.findIndex((value) => String(value).trim().toLowerCase() === "email");
  const statusColumn = headers.findIndex((value) => String(value).trim().toLowerCase() === "status");
  const roleColumn = headers.findIndex((value) => String(value).trim().toLowerCase() === "role");
  if (emailColumn < 0) return { active: false, role: "" };
  const normalizedEmail = email.trim().toLowerCase();
  const member = rows.find((row) => String(row[emailColumn] || "").trim().toLowerCase() === normalizedEmail);
  if (!member) return { active: false, role: "" };
  const status = String(statusColumn < 0 ? "" : member[statusColumn] || "").trim().toLowerCase();
  return {
    active: !status || status === "active",
    role: String(roleColumn < 0 ? "" : member[roleColumn] || "").trim(),
  };
}

export async function isActiveTeamEmail(sheets: ReturnType<typeof google.sheets>, spreadsheetId: string, email: string) {
  return (await getTeamAccess(sheets, spreadsheetId, email)).active;
}

export async function isKitchenManagerEmail(sheets: ReturnType<typeof google.sheets>, spreadsheetId: string, email: string) {
  const access = await getTeamAccess(sheets, spreadsheetId, email);
  return access.active && ["inventory keeper", "inventory manager", "kitchen manager"].includes(access.role.toLowerCase());
}

export function isPrimaryManagerEmail(email: string) {
  return email.trim().toLowerCase() === primaryManagerEmail;
}
