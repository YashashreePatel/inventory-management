import { NextRequest, NextResponse } from "next/server";
import { googleEmailForRequest, isActiveTeamEmail, sheetsClientForRequest } from "../_lib/team-access";

type SheetRow = string[];

function timestampValue(value: string) {
  const normalized = value.trim().replace(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})(?::(\d{2}))?$/, (_match, date: string, time: string, seconds?: string) => `${date}T${time}:${seconds || "00"}Z`);
  const time = Date.parse(normalized);
  return Number.isFinite(time) ? time : 0;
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
    const email = await googleEmailForRequest(request);
    if (!email || !await isActiveTeamEmail(sheets, spreadsheetId, email)) return deniedResponse();

    const [inventoryResult, movementResult, teamResult, categoryResult] = await Promise.all([
      sheets.spreadsheets.values.get({ spreadsheetId, range: "Inventory!A1:H" }),
      sheets.spreadsheets.values.get({ spreadsheetId, range: "Movements!A2:G" }),
      sheets.spreadsheets.values.get({ spreadsheetId, range: "Team!A2:D" }),
      sheets.spreadsheets.values.get({ spreadsheetId, range: "Categories!A2:C" }),
    ]);

    const inventoryRows = (inventoryResult.data.values || []).slice(1);
    const movementRows = (movementResult.data.values || []).filter((row: SheetRow) => row.some((value) => String(value || "").trim()));
    const itemBySheetId = new Map(inventoryRows.map((row: SheetRow, index: number) => [String(row[0] || index + 1), row]));
    const movements = movementRows.map((row: SheetRow) => {
      const inventoryRow = itemBySheetId.get(String(row[1] || ""));
      return {
        timestamp: String(row[0] || ""),
        itemId: String(row[1] || ""),
        itemName: String(row[2] || inventoryRow?.[1] || "Unknown item"),
        action: String(row[3] || "adjust").toLowerCase(),
        quantity: Number(row[4]) || 0,
        user: String(row[5] || "Kitchen team"),
        notes: String(row[6] || ""),
        unit: String(inventoryRow?.[5] || "items"),
      };
    }).sort((a, b) => timestampValue(b.timestamp) - timestampValue(a.timestamp));

    const now = new Date();
    const weekStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
    const activityThisWeek = movements.filter((movement) => {
      const timestamp = timestampValue(movement.timestamp);
      return timestamp >= weekStart.getTime() && timestamp <= now.getTime();
    }).length;
    const teamMembers = (teamResult.data.values || []).filter((row: SheetRow) => {
      const hasIdentity = String(row[0] || "").trim() || String(row[1] || "").trim();
      const status = String(row[3] || "").trim().toLowerCase();
      return hasIdentity && (!status || status === "active");
    }).length;

    return NextResponse.json({
      activityThisWeek,
      teamMembers,
      // Keep the complete movement history available to the Activity tab;
      // the Overview card applies its own shorter preview limit in the UI.
      recentActivity: movements,
      categories: (categoryResult.data.values || []).filter((row: SheetRow) => String(row[1] || "").trim()).map((row: SheetRow) => ({ sheetId: String(row[0] || ""), name: String(row[1] || "").trim(), gujarati: String(row[2] || "").trim() })),
    });
  } catch {
    return NextResponse.json({ error: "Could not load overview data from Google Sheets." }, { status: 502 });
  }
}
