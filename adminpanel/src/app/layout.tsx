import type { Metadata } from "next";
import { getThemeCssVars } from "@/theme/themeCssVars";
import "./globals.css";

export const metadata: Metadata = {
  title: "Valmax Admin Panel",
  description: "Valmax Admin Panel for managing live festival quests, tasks, and player profiles.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const themeVars = getThemeCssVars("dark");

  return (
    <html lang="en" style={themeVars}>
      <body>{children}</body>
    </html>
  );
}
