import type { Metadata } from "next";
import { getThemeCssVars } from "@/theme/themeCssVars";
import "./globals.css";

export const metadata: Metadata = {
  title: "BP!F VI Admin",
  description: "BP!F VI festival operations console for creating and publishing live tasks.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const themeVars = getThemeCssVars("dark");

  return (
    <html lang="en" style={themeVars}>
      <body>{children}</body>
    </html>
  );
}
