import type { Metadata } from "next";
import type { ReactNode } from "react";
import { defaultTheme, themeBootstrap } from "./theme-preference";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ruang SKD | Latihan CPNS",
  description: "Latihan TWK, TIU, dan TKP dengan pembahasan langsung dan tryout berwaktu.",
  icons: { icon: { url: "/ruang-skd-logo.png", type: "image/png", sizes: "256x256" } },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-theme={defaultTheme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
