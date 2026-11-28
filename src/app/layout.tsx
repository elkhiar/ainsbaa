import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getI18n } from "@/lib/i18n";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: { default: "عين السبع ديالنا · Notre Ain Sbaa", template: "%s · عين السبع ديالنا" },
  description: "Signaler un problème dans l’arrondissement d’Aïn Sebaâ et suivre son traitement.",
  icons: { icon: "/crest.png" },
};

export const viewport: Viewport = { themeColor: "#1F4D2B", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { lang, t, dir } = await getI18n();
  return (
    <html lang={lang === "fr" ? "fr" : "ar"} dir={dir}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@400;500;600&family=Inter:opsz,wght@14..32,400..600&display=swap" />
      </head>
      <body>
        <div className="shell">
          <Header t={t} lang={lang} />
          {children}
          <footer className="footer">
            <a href="/donnees">{t.privacyLink}</a>
          </footer>
        </div>
      </body>
    </html>
  );
}
