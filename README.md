# BAPS Kitchen Inventory

Mobile-friendly inventory dashboard MVP for the BAPS kitchen.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Current MVP

- Dashboard summary cards
- Searchable inventory table
- All-items and low-stock views
- Stock receiving and stock usage modal
- Low-stock attention panel
- Recent activity panel
- Responsive layout for phones and tablets

The current data is seeded in `app/page.tsx` and is held in client state. It resets after a refresh.

## Google Sheet

A sample inventory spreadsheet has been created for the project:

https://docs.google.com/spreadsheets/d/1_vSvVIiE_WBGUcU_mjdlqM1zADiMqSKwATZQuk-ARg4/edit

It contains:

- `Inventory`: current item quantities and minimum stock levels
- `Movements`: stock history with action, quantity, user, and notes

The website should connect to this spreadsheet through a server-side Google service account. Store the service account JSON in Vercel Environment Variables, not in the repository.

## Next implementation step

Connect Supabase for:

1. Supabase Auth and role-based access
2. `items`, `categories`, `locations`, and `stock_movements` tables
3. Row Level Security policies
4. Server-side stock movement transactions
5. Persistent activity history and low-stock reporting
