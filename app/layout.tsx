import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Kantor AI — Intelligent Workspace",
  description: "Multi-agent AI workspace untuk merencanakan dan mengembangkan proyek.",
  applicationName: "Kantor AI",
  manifest: "/manifest.json"
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b1020" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
