import type { Metadata, Viewport } from "next";
import { Barlow, Cairo, Chakra_Petch, JetBrains_Mono } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { Cursor } from "@/components/shell/Cursor";
import { ServiceWorker } from "@/components/shell/ServiceWorker";
import { TwinProvider } from "@/components/twin/TwinProvider";
import { LangProvider } from "@/lib/i18n/LangProvider";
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

// police arabe (utilisée quand la langue est l'arabe)
const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "NAMIB·OS — Salle 12 immersive du musée",
    template: "%s · NAMIB·OS",
  },
  description:
    "Musée des réussites de l'Humanité, salle 12 immersive « Le désert du Namib » : jumeau numérique du bracelet KUISEB porté par chaque visiteur, la salle réagit seule au danger. Nuit de l'Info 2026, défi Ctrl+Alt+Lab.",
  // iPhone : icône et plein écran quand le site est ajouté à l'écran d'accueil
  appleWebApp: { capable: true, title: "NAMIB·OS", statusBarStyle: "black-translucent" },
  icons: { apple: "/apple-touch-icon.png" },
};


export const viewport: Viewport = {
  themeColor: "#0f0b09",
};

// Applique le thème choisi AVANT le premier affichage (sinon flash de la mauvaise couleur).
// Par défaut : préférence du système, sinon mode nuit.
const themeScript = `try{var t=localStorage.getItem("namib-theme")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark");document.documentElement.dataset.theme=t;if(t==="light")document.querySelector('meta[name="theme-color"]')?.setAttribute("content","#f4ecdd");if(localStorage.getItem("namib-fatigue")==="1")document.documentElement.classList.add("fatigue");var l=localStorage.getItem("namib-lang");
if(l==="en"||l==="ar"){var h=document.documentElement;h.lang=l;h.dir=l==="ar"?"rtl":"ltr";h.classList.add("i18n-wait");setTimeout(function(){h.classList.remove("i18n-wait")},1500)}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${chakra.variable} ${barlow.variable} ${jetbrains.variable} ${cairo.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">
        <LangProvider>
          <TwinProvider>
            <AppShell>{children}</AppShell>
            <Cursor />
            <ServiceWorker />

          </TwinProvider>
        </LangProvider>

      </body>
    </html>
  );
}
