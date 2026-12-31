import { NextRequest, NextResponse } from "next/server";
import { getTeamAccess, googleEmailForRequest, isPrimaryManagerEmail, sheetsClientForRequest } from "../../_lib/team-access";

export async function GET(request: NextRequest) {
  const name = request.cookies.get("google_user_name")?.value;
  const email = await googleEmailForRequest(request).catch(() => null);
  const sheets = sheetsClientForRequest(request);
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!name || !email || !sheets || !spreadsheetId) return NextResponse.json({ authenticated: false }, { status: 401 });
  let role = "";
  try {
    const access = await getTeamAccess(sheets, spreadsheetId, email);
    role = access.role;
    if (!access.active) {
      const response = NextResponse.json({ authenticated: false, error: "not_allowed" }, { status: 403 });
      response.cookies.delete("google_refresh_token");
      response.cookies.delete("google_user_name");
      response.cookies.delete("google_user_email");
      return response;
    }
  } catch {
    return NextResponse.json({ authenticated: false, error: "team_unavailable" }, { status: 502 });
  }
  return NextResponse.json({ authenticated: true, name, email, role, canManageTeam: isPrimaryManagerEmail(email) });
}
