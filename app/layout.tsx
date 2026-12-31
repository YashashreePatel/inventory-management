import type { Metadata } from "next";
import "./globals.css";
import "./baps-theme.css";

export const metadata: Metadata = {
  title: "BAPS Kitchen Inventory",
  description: "Simple, shared inventory management for the BAPS kitchen.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
