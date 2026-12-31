import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import { googleEmailForRequest, isActiveTeamEmail, sheetsClientForRequest } from "../_lib/team-access";

async function appendMovement(sheets: ReturnType<typeof google.sheets>, spreadsheetId: string, row: { itemId: string; itemName: string; action: string; quantity: number; user: string; notes?: string }) {
  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: "Movements!A:G",
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [[new Date().toISOString(), row.itemId, row.itemName, row.action, row.quantity, row.user, row.notes || ""]] },
  });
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
    const result = await sheets.spreadsheets.values.get({ spreadsheetId, range: "Inventory!A1:I" });
    const [headers = [], ...rows] = result.data.values || [];
    return NextResponse.json({ headers, rows });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unable to read Google Sheets.";
    if (message.toLowerCase().includes("insufficient authentication scopes")) {
      return NextResponse.json(
        { error: "Google Sheets permission is missing. Sign out, remove this app from your Google Account permissions, and sign in again." },
        { status: 403 },
      );
    }
    return NextResponse.json({ error: "Unable to read the inventory sheet." }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const sheets = sheetsClientForRequest(request);
  if (!sheets) return NextResponse.json({ error: "Google sign-in required." }, { status: 401 });
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  if (!spreadsheetId) return NextResponse.json({ error: "GOOGLE_SHEET_ID is not configured." }, { status: 500 });

  try {
    const email = await googleEmailForRequest(request);
    if (!email || !await isActiveTeamEmail(sheets, spreadsheetId, email)) return deniedResponse();
    const actor = request.cookies.get("google_user_name")?.value || email;
    const body = await request.json();
    const result = await sheets.spreadsheets.values.get({ spreadsheetId, range: "Inventory!A1:I" });
    const rows = (result.data.values || []).slice(1);

    if (body.kind === "stockCount") {
      if (!Array.isArray(body.updates)) return NextResponse.json({ error: "No stock counts were provided." }, { status: 400 });
      const changes: { range: string; values: number[][] }[] = [];
      const savedUpdates: { itemId: number; quantity: number }[] = [];
      const movementRows: string[][] = [];
      for (const update of body.updates) {
        const itemId = Number(update?.itemId);
        const quantity = Number(update?.quantity);
        if (!Number.isInteger(itemId) || itemId < 1 || !Number.isFinite(quantity) || quantity < 0) {
          return NextResponse.json({ error: "Each stock count must be zero or more." }, { status: 400 });
        }
        const rowIndex = itemId - 1;
        if (rowIndex >= rows.length) return NextResponse.json({ error: "An item was not found in the inventory sheet. Refresh and try again." }, { status: 404 });
        const sheetRow = rows[rowIndex];
        const previousQuantity = Number(sheetRow?.[4]) || 0;
        changes.push({ range: `Inventory!E${rowIndex + 2}`, values: [[quantity]] });
        savedUpdates.push({ itemId, quantity });
        movementRows.push([new Date().toISOString(), String(sheetRow?.[0] || itemId), String(sheetRow?.[1] || "Unknown item"), "adjust", String(quantity - previousQuantity), actor, "Stock count adjustment"]);
      }
      if (changes.length) {
        await sheets.spreadsheets.values.batchUpdate({
          spreadsheetId,
          requestBody: { valueInputOption: "USER_ENTERED", data: changes },
        });
        await sheets.spreadsheets.values.append({ spreadsheetId, range: "Movements!A:G", valueInputOption: "USER_ENTERED", insertDataOption: "INSERT_ROWS", requestBody: { values: movementRows } });
      }
      return NextResponse.json({ ok: true, updates: savedUpdates });
    }

    if (body.kind === "movement") {
      const itemId = Number(body.itemId);
      const quantity = Number(body.quantity);
      if (!Number.isInteger(itemId) || itemId < 1 || !Number.isFinite(quantity) || quantity < 1 || !["receive", "use", "waste"].includes(body.action)) {
        return NextResponse.json({ error: "Please provide a valid item, action, and quantity." }, { status: 400 });
      }
      const rowIndex = rows.findIndex((row, index) => Number(row[0]) === itemId || index + 1 === itemId);
      if (rowIndex < 0) return NextResponse.json({ error: "That item was not found in the inventory sheet. Refresh and try again." }, { status: 404 });
      const currentQuantity = Number(rows[rowIndex]?.[4]) || 0;
      const nextQuantity = currentQuantity + (body.action === "receive" ? quantity : -quantity);
      if (nextQuantity < 0) return NextResponse.json({ error: "The quantity used cannot be greater than the current stock." }, { status: 400 });
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `Inventory!E${rowIndex + 2}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [[nextQuantity]] },
      });
      await appendMovement(sheets, spreadsheetId, { itemId: String(rows[rowIndex]?.[0] || itemId), itemName: String(rows[rowIndex]?.[1] || "Unknown item"), action: String(body.action), quantity, user: actor });
      return NextResponse.json({ ok: true, itemId, quantity: nextQuantity });
    }

    if (body.kind === "newItem") {
      const item = body.item || {};
      const name = String(item.name || "").trim();
      const category = String(item.category || "").trim();
      const nameGujarati = String(item.nameGujarati || "").trim();
      const unit = String(item.unit || "").trim();
      const image = String(item.image || "📦").trim();
      const quantity = Number(item.quantity);
      const minimum = Number(item.minimum);
      const location = String(item.location || "Kitchen").trim();
      if (!name || !category || !unit || !Number.isFinite(quantity) || quantity < 0 || !Number.isFinite(minimum) || minimum < 0) {
        return NextResponse.json({ error: "Enter an item name, category, unit, and valid quantities." }, { status: 400 });
      }
      const normalize = (value: unknown) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");
      const duplicateLocation = rows.some((row) => normalize(row[1]) === normalize(name) && normalize(row[2]) === normalize(category) && normalize(row[5]) === normalize(unit) && normalize(row[7]) === normalize(location));
      if (duplicateLocation) return NextResponse.json({ error: `${name} already has a stock record at ${location}. Use the stock count to update that location, or choose another location.` }, { status: 409 });
      const id = rows.length + 1;
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: "Inventory!A:I",
        valueInputOption: "USER_ENTERED",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: [[id, name, category, image, quantity, unit, minimum, location, nameGujarati]] },
      });
      await appendMovement(sheets, spreadsheetId, { itemId: String(id), itemName: name, action: "add", quantity, user: actor, notes: "New inventory item" });
      return NextResponse.json({ ok: true, item: { id, name, nameGujarati, category, image, quantity, unit, minimum, location } }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown inventory update." }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unable to update Google Sheets.";
    if (message.toLowerCase().includes("insufficient authentication scopes")) {
      return NextResponse.json({ error: "Google Sheets permission is missing. Sign out, remove this app from your Google Account permissions, and sign in again." }, { status: 403 });
    }
    return NextResponse.json({ error: "Could not save this change to Google Sheets. Please try again." }, { status: 502 });
  }
}
