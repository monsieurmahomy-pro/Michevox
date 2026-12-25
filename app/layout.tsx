import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import CookieBanner from "@/components/legal/CookieBanner";
import AudienceInsights from "@/components/analytics/AudienceInsights";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const siteUrl = "https://michevox.com";
const title = "Michevox — Créez votre boutique en ligne en Afrique";
const description =
  "Créez une boutique en ligne, encaissez via Mobile Money, gérez WhatsApp et ne payez que 5 % quand vous vendez. Plateforme Michevox pour vendeurs en Guinée et en Afrique.";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s | Michevox",
  },
  description,
  keywords: [
    "Michevox",
    "boutique en ligne",
    "e-commerce Afrique",
    "Guinée",
    "Mobile Money",
    "LengoPay",
    "WhatsApp Business",
    "marketplace",
  ],
  authors: [{ name: "Michevox" }],
  creator: "Michevox",
  alternates: { canonical: siteUrl },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: siteUrl,
    siteName: "Michevox",
    title,
    description,
    images: [
      {
        url: "/og-michevox.jpg",
        width: 1200,
        height: 630,
        alt: "Michevox — boutiques en ligne, WhatsApp et paiements",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-michevox.jpg"],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icone-michevox.ico" },
      { url: "/logo-icon.svg", type: "image/svg+xml" },
    ],
    apple: "/logo-michevox.png",
    shortcut: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={inter.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("michevox-theme")||localStorage.getItem("koimpah-theme");var dark=t==="dark"||((!t||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);var d=document.documentElement;d.classList.add(dark?"dark":"light");d.style.colorScheme=dark?"dark":"light";}catch(e){}})();`,
          }}
        />
      </head>
      <body className={inter.className}>
        <ThemeProvider>
          {children}
          <CookieBanner />
          <AudienceInsights />
        </ThemeProvider>
      </body>
    </html>
  );
}
