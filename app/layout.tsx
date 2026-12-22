import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";

export const metadata: Metadata = {
  title: "Michevox — Plateforme intelligente de vente en ligne",
  description:
    "Gérez vos boutiques, automatisez vos ventes et boostez votre commerce depuis une interface moderne. Conçu pour l'Afrique.",
  keywords:
    "Michevox, e-commerce, CRM, boutique en ligne, automation, SaaS, Afrique, Mobile Money",
  icons: {
    icon: [{ url: "/favicon.ico" }, { url: "/icone-michevox.ico" }],
    apple: "/logo-michevox.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("michevox-theme")||localStorage.getItem("koimpah-theme");var dark=t==="dark"||((!t||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);var d=document.documentElement;d.classList.add(dark?"dark":"light");d.style.colorScheme=dark?"dark":"light";}catch(e){}})();`,
          }}
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
