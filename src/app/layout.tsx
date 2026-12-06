import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "v4000 Bay Housing Atlas \u2014 Solo Palo Alto-Cupertino April Relocation & Cashflow" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
