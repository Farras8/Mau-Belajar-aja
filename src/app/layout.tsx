import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { defaultTheme, themeBootstrap } from "./theme-preference";
import "./globals.css";

const lora = localFont({
  src: "./fonts/lora-latin.woff2",
  variable: "--font-lora",
  weight: "400 700",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const nunito = localFont({
  src: "./fonts/nunito-latin.woff2",
  variable: "--font-nunito",
  weight: "400 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ruang SKD | Latihan CPNS",
  description: "Latihan TWK, TIU, dan TKP dengan pembahasan langsung dan tryout berwaktu.",
  icons: { icon: { url: "/ruang-skd-logo-sore.png", type: "image/png", sizes: "256x256" } },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${lora.variable} ${nunito.variable}`} data-theme={defaultTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
