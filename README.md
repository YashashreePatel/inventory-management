# BAPS Kitchen Inventory

Mobile-friendly inventory dashboard MVP for the BAPS kitchen.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Google sign-in setup

In Google Cloud Console, open the OAuth 2.0 Web application client used by this app and add this exact value under **Authorized redirect URIs**:

```text
http://localhost:3000/api/auth/google/callback
```

The value must match character-for-character, including `http`, the port, and the path. For the deployed app, add the production callback as a second URI, for example:

```text
https://your-domain.vercel.app/api/auth/google/callback
```

Set `GOOGLE_REDIRECT_URI` to the matching callback URL in each environment, then restart the dev server after changing `.env.local`.

If Google shows `Error 403: access_denied` while the OAuth app is in **Testing** status, open **Google Cloud Console → Google Auth Platform → Audience**, find **Test users**, and add the Google account that will sign in. Save the change and try again. If this will be used by more people outside your Workspace, the app must eventually be published or configured with the appropriate Workspace audience.

If sign-in succeeds but the inventory request reports `insufficient authentication scopes`, remove the app from [Google Account third-party connections](https://myaccount.google.com/connections), then sign in again and approve the Google Sheets permission. The app requests the Sheets scope so it can read and later update the inventory spreadsheet.

## Current MVP

- Dashboard summary cards
- Searchable inventory table
- All-items and low-stock views
- Stock receiving and stock usage modal
- Low-stock attention panel
- Recent activity panel
- Responsive layout for phones and tablets

Inventory data is read from the `Inventory` sheet and stock changes are written back to Google Sheets. Team roster changes are stored in the `Team` sheet.

## Google Sheet

A sample inventory spreadsheet has been created for the project:

https://docs.google.com/spreadsheets/d/1_vSvVIiE_WBGUcU_mjdlqM1zADiMqSKwATZQuk-ARg4/edit

It contains:

- `Inventory`: current item quantities and minimum stock levels
- `Movements`: stock history with action, quantity, user, and notes
- `Team`: allowlist with the columns `Name`, `Email`, `Role`, and `Status`

For stock in more than one place, add one `Inventory` row per item and storage location. Reuse the same item name, category, and unit, but give each row its own quantity and location (for example, walnuts / 2 bags / Outside storage and walnuts / 18 bags / Freezer). The app combines those rows for the item total and keeps location quantities separately countable.

Before anyone signs in, make sure the `Team` tab exists and add the primary inventory keeper's and kitchen members' names and Google emails. Use the exact headers `Name`, `Email`, `Role`, and `Status`. Set the primary user's role to `Inventory keeper` (legacy `Inventory manager` and `Kitchen manager` are also accepted); other roles can be `Kitchen team member`. Role may be blank for a member, and Status may be blank (blank means active). Only rows with a blank status or `Active` can sign in; existing sessions are checked again against the sheet. Only an active inventory keeper/manager can change the team list in the app. The spreadsheet must also be shared with the people who need to use it because Google Sheets access is performed through their Google sign-in.

## Next implementation step

Connect Supabase for:

1. Supabase Auth and role-based access
2. `items`, `categories`, `locations`, and `stock_movements` tables
3. Row Level Security policies
4. Server-side stock movement transactions
5. Persistent activity history and low-stock reporting
