import type { Metadata, Viewport } from "next";
import { Noto_Sans_Sinhala, Noto_Sans_Tamil, Nunito } from "next/font/google";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { ScrollReveal } from "@/components/layout/ScrollReveal";
import { PwaSetup } from "@/components/pwa/PwaSetup";
import { I18nProvider } from "@/lib/i18n/client";
import { UI_LANGS, getUiLanguage, isUiLang, langDir } from "@/lib/i18n/config";
import { loadMessages } from "@/lib/i18n/messages";
import { getMessages } from "@/lib/i18n/server";
import "../globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const notoSinhala = Noto_Sans_Sinhala({
  variable: "--font-sinhala",
  subsets: ["sinhala"],
  weight: ["500", "700"],
  preload: false,
});

const notoTamil = Noto_Sans_Tamil({
  variable: "--font-tamil",
  subsets: ["tamil"],
  weight: ["500", "700"],
  preload: false,
});

/** Every page is prerendered once per interface language (proxy.ts picks which one to serve). */
export function generateStaticParams() {
  return UI_LANGS.map((code) => ({ lang: code }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getMessages();
  return {
    title: { default: "Rasa", template: "%s · Rasa" },
    description: t.meta.description,
    // iOS "Add to Home Screen" opens full screen, without Safari's toolbar (see app/manifest.ts).
    // black-translucent lets photo heroes run under the status bar; its text is always white,
    // so <StatusBand /> keeps it readable on sand pages.
    appleWebApp: { capable: true, title: "Rasa", statusBarStyle: "black-translucent" },
  };
}

// Lets content run under the notch / home indicator; safe-area insets keep controls clear.
export const viewport: Viewport = {
  viewportFit: "cover",
  // Browser chrome tint (mirrors --sand). Photo-hero pages override it with --live-bg.
  themeColor: "#f6f2ea",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const code = await lang();
  if (!isUiLang(code)) notFound();
  const messages = await loadMessages(code);
  // Tamil gets its own font for the whole interface; other scripts fall back to system fonts.
  const scriptFont = getUiLanguage(code).font ?? "";

  return (
    <html
      lang={code}
      dir={langDir(code)}
      className={`${nunito.variable} ${notoSinhala.variable} ${notoTamil.variable} h-full antialiased`}
    >
      <body className={`min-h-full flex flex-col ${scriptFont}`}>
        {/* Dark strip behind the white home-screen-app status bar; 0 px tall in a browser tab. */}
        <div aria-hidden="true" className="status-band" />
        <I18nProvider lang={code} messages={messages}>
          <PwaSetup />
          <ScrollReveal />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
