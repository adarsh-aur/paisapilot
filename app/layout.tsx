import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  IBM_Plex_Mono,
  Noto_Sans,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
} from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageProvider";
import { StatementProvider } from "@/components/StatementProvider";
import { AppShell } from "@/components/AppShell";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const notoSans = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans",
  display: "swap",
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bn",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-hi",
  display: "swap",
});

const ibmMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PaisaPilot — See where your money really goes",
  description:
    "X-ray any money document, check every rupee, and ask about it in Bengali, Hindi or English.",
  openGraph: {
    title: "PaisaPilot — See where your money really goes",
    description:
      "X-ray any money document, check every rupee, and ask about it in Bengali, Hindi or English.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PaisaPilot — See where your money really goes",
    description:
      "X-ray any money document, check every rupee, and ask about it in Bengali, Hindi or English.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${notoSans.variable} ${notoBengali.variable} ${notoDevanagari.variable} ${ibmMono.variable}`}
    >
      <body className="font-sans antialiased">
        <LanguageProvider>
          <StatementProvider>
            <AppShell>{children}</AppShell>
          </StatementProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
