import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BAPS Kitchen Inventory",
  description: "Simple, shared inventory management for the BAPS kitchen.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><style>{`.language-toggle{display:flex;align-items:center;gap:3px;padding:3px;border:1px solid #dfe5e1;border-radius:20px;background:#fff;font-size:11px;font-weight:600;color:#7d8984}.language-toggle span{padding:5px 9px;border-radius:15px}.language-toggle .language-selected{background:#146b50;color:#fff}.item-dot{font-size:0;background-image:url('/inventory-items.png');background-size:400% 200%;background-repeat:no-repeat;background-color:#f2e7ce}.item-dot:nth-child(1){background-position:0 0}.item-dot:nth-child(2){background-position:33.333% 0}.item-dot:nth-child(3){background-position:66.666% 0}.item-dot:nth-child(4){background-position:100% 0}.item-dot:nth-child(5){background-position:0 100%}.item-dot:nth-child(6){background-position:33.333% 100%}.item-dot:nth-child(7){background-position:66.666% 100%}.item-dot:nth-child(8){background-position:100% 100%}`}</style>{children}</body>
    </html>
  );
}
