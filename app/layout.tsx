import type { Metadata, Viewport } from "next";
import { Barlow, Chakra_Petch, JetBrains_Mono } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { Cursor } from "@/components/shell/Cursor";
import { TwinProvider } from "@/components/twin/TwinProvider";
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
  title: {
    default: "NAMIB·OS — Cockpit de l'explorateur",
    template: "%s · NAMIB·OS",
  },
  description:
    "Assistance numérique d'un explorateur en conditions extrêmes : supervision en temps réel du bracelet connecté KUISEB, alertes et analyses. Nuit de l'Info 2026.",
};

export const viewport: Viewport = {
  themeColor: "#0f0b09",
};

// Applique le thème choisi AVANT le premier affichage (sinon flash de la mauvaise couleur).
// Par défaut : préférence du système, sinon mode nuit.
const themeScript = `try{var t=localStorage.getItem("namib-theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t;if(t==="light")document.querySelector('meta[name="theme-color"]')?.setAttribute("content","#f4ecdd")}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${chakra.variable} ${barlow.variable} ${jetbrains.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <TwinProvider>
          <AppShell>{children}</AppShell>
          <Cursor />
        </TwinProvider>
      </body>
    </html>
  );
}
