import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { googleEmailForRequest, isActiveTeamEmail, isPrimaryManagerEmail, sheetsClientForRequest } from "../_lib/team-access";

const sheetTitle = "Team";
const headers = ["Name", "Email", "Role", "Status"];
const roles = ["Inventory keeper", "Inventory manager", "Kitchen manager", "Kitchen team member"];
const statuses = ["Active", "Inactive"];

async function getTeamSheet(sheets: ReturnType<typeof google.sheets>, spreadsheetId: string) {
  const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId, fields: "sheets(properties(sheetId,title))" });
  let teamSheet = spreadsheet.data.sheets?.find((sheet) => sheet.properties?.title === sheetTitle);
  if (!teamSheet) {
    const created = await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: [{ addSheet: { properties: { title: sheetTitle } } }] } });
    teamSheet = created.data.replies?.[0]?.addSheet;
    await sheets.spreadsheets.values.update({ spreadsheetId, range: `${sheetTitle}!A1:D1`, valueInputOption: "RAW", requestBody: { values: [headers] } });
  }
  return teamSheet;
}

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("insufficient authentication scopes")) return NextResponse.json({ error: "Google Sheets permission is missing. Sign out, remove this app from your Google Account permissions, and sign in again." }, { status: 403 });
  return NextResponse.json({ error: "Could not access the team sheet. Check your Google Sheets access and try again." }, { status: 502 });
}

function deniedResponse() {
  const response = NextResponse.json({ error: "Your Google account is not on the active kitchen team list." }, { status: 403 });
  response.cookies.delete("google_refresh_token");
  response.cookies.delete("google_user_name");
  response.cookies.delete("google_user_email");
  return response;
}

export async function GET(request: NextRequest) {
  const sheets = sheetsClientForRequest(request);
  if (!sheets) return NextResponse.json({ error: "Google sign-in required." }, { status: 401 });
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!spreadsheetId) return NextResponse.json({ error: "GOOGLE_SHEET_ID is not configured." }, { status: 500 });
  try {
    const signedInEmail = await googleEmailForRequest(request);
    if (!signedInEmail || !await isActiveTeamEmail(sheets, spreadsheetId, signedInEmail)) return deniedResponse();
    await getTeamSheet(sheets, spreadsheetId);
    const result = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${sheetTitle}!A1:D` });
    const rows = (result.data.values || []).slice(1);
    return NextResponse.json({ members: rows.map((row, index) => ({ rowId: index + 2, name: String(row[0] || ""), email: String(row[1] || ""), role: roles.includes(String(row[2])) ? String(row[2]) : "Kitchen team member", status: statuses.includes(String(row[3])) ? String(row[3]) : statuses[0] })).filter((member) => member.name || member.email) });
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: NextRequest) {
  const sheets = sheetsClientForRequest(request);
  if (!sheets) return NextResponse.json({ error: "Google sign-in required." }, { status: 401 });
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!spreadsheetId) return NextResponse.json({ error: "GOOGLE_SHEET_ID is not configured." }, { status: 500 });
  try {
    const signedInEmail = await googleEmailForRequest(request);
    if (!signedInEmail || !await isActiveTeamEmail(sheets, spreadsheetId, signedInEmail)) return deniedResponse();
    if (!isPrimaryManagerEmail(signedInEmail)) return NextResponse.json({ error: "Only the primary inventory manager can change the team list." }, { status: 403 });
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const role = String(body.role || roles[1]);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !roles.includes(role)) return NextResponse.json({ error: "Enter a name, valid email, and role." }, { status: 400 });
    await getTeamSheet(sheets, spreadsheetId);
    const existing = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${sheetTitle}!A2:D` });
    if ((existing.data.values || []).some((row) => String(row[1] || "").trim().toLowerCase() === email)) return NextResponse.json({ error: "That email is already on the team sheet." }, { status: 409 });
    await sheets.spreadsheets.values.append({ spreadsheetId, range: `${sheetTitle}!A:D`, valueInputOption: "USER_ENTERED", insertDataOption: "INSERT_ROWS", requestBody: { values: [[name, email, role, statuses[0]]] } });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) { return errorResponse(error); }
}

export async function PATCH(request: NextRequest) {
  const sheets = sheetsClientForRequest(request);
  if (!sheets) return NextResponse.json({ error: "Google sign-in required." }, { status: 401 });
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!spreadsheetId) return NextResponse.json({ error: "GOOGLE_SHEET_ID is not configured." }, { status: 500 });
  try {
    const signedInEmail = await googleEmailForRequest(request);
    if (!signedInEmail || !await isActiveTeamEmail(sheets, spreadsheetId, signedInEmail)) return deniedResponse();
    if (!isPrimaryManagerEmail(signedInEmail)) return NextResponse.json({ error: "Only the primary inventory manager can change the team list." }, { status: 403 });
    const body = await request.json();
    const rowId = Number(body.rowId);
    const role = body.role === undefined ? undefined : String(body.role);
    const status = body.status === undefined ? undefined : String(body.status);
    if (!Number.isInteger(rowId) || rowId < 2 || (role !== undefined && !roles.includes(role)) || (status !== undefined && !statuses.includes(status)) || (role === undefined && status === undefined)) return NextResponse.json({ error: "Choose a valid member and role or status." }, { status: 400 });
    await getTeamSheet(sheets, spreadsheetId);
    const current = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${sheetTitle}!A${rowId}:B${rowId}` });
    if (!current.data.values?.[0]?.some((value) => String(value || "").trim())) return NextResponse.json({ error: "That team member was not found. Refresh and try again." }, { status: 404 });
    const data = [...(role ? [{ range: `${sheetTitle}!C${rowId}`, values: [[role]] }] : []), ...(status ? [{ range: `${sheetTitle}!D${rowId}`, values: [[status]] }] : [])];
    await sheets.spreadsheets.values.batchUpdate({ spreadsheetId, requestBody: { valueInputOption: "USER_ENTERED", data } });
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}

export async function DELETE(request: NextRequest) {
  const sheets = sheetsClientForRequest(request);
  if (!sheets) return NextResponse.json({ error: "Google sign-in required." }, { status: 401 });
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!spreadsheetId) return NextResponse.json({ error: "GOOGLE_SHEET_ID is not configured." }, { status: 500 });
  try {
    const email = await googleEmailForRequest(request);
    if (!email || !await isActiveTeamEmail(sheets, spreadsheetId, email)) return deniedResponse();
    if (!isPrimaryManagerEmail(email)) return NextResponse.json({ error: "Only the primary inventory manager can change the team list." }, { status: 403 });
    const rowId = Number(new URL(request.url).searchParams.get("rowId"));
    if (!Number.isInteger(rowId) || rowId < 2) return NextResponse.json({ error: "Choose a valid team member." }, { status: 400 });
    const teamSheet = await getTeamSheet(sheets, spreadsheetId);
    const current = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${sheetTitle}!A${rowId}:B${rowId}` });
    if (!current.data.values?.[0]?.some((value) => String(value || "").trim())) return NextResponse.json({ error: "That team member was not found. Refresh and try again." }, { status: 404 });
    const sheetId = teamSheet?.properties?.sheetId;
    if (sheetId === undefined) return NextResponse.json({ error: "Team sheet was not found." }, { status: 404 });
    await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: [{ deleteDimension: { range: { sheetId, dimension: "ROWS", startIndex: rowId - 1, endIndex: rowId } } }] } });
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
