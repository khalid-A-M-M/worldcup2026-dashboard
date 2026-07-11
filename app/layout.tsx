import type { Metadata } from "next";
import { Archivo, IBM_Plex_Sans_Arabic, Reem_Kufi, Tajawal, Space_Mono } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], weight: ["500", "700", "900"], variable: "--font-archivo" });
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-plex" });
const reem = Reem_Kufi({ subsets: ["arabic"], weight: ["600", "700"], variable: "--font-reem" });
const tajawal = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "700", "800", "900"], variable: "--font-tajawal" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "كأس العالم 2026 — لوحة المعلومات",
  description: "لوحة معلومات مباشرة لكأس العالم 2026",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${archivo.variable} ${plex.variable} ${reem.variable} ${tajawal.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
