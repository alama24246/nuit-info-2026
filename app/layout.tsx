import type { Metadata, Viewport } from "next";
import { Barlow, Chakra_Petch, JetBrains_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site/SiteHeader";
import "./globals.css";

const chakra = Chakra_Petch({
  variable: "--font-chakra",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NAMIB·OS — Cockpit de l'explorateur",
  description:
    "Assistance numérique d'un explorateur en conditions extrêmes : cockpit, alertes et bracelet connecté KUISEB. Nuit de l'Info 2026.",
};

export const viewport: Viewport = {
  themeColor: "#0f0b09",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${chakra.variable} ${barlow.variable} ${jetbrains.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-line/70 px-4 py-6 text-center text-xs text-sand-mute sm:px-6">
          NAMIB·OS — prototype réalisé pendant la Nuit de l&apos;Info 2026 · sujet « L&apos;assistance numérique d&apos;un
          explorateur en conditions extrêmes » · toutes les mesures sont simulées
        </footer>
      </body>
    </html>
  );
}
