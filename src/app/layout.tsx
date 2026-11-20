import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { PwaUpdater } from "@/components/PwaUpdater";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ["500", "600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SALT-PRO | Plataforma Multimedia Premium",
  description:
    "SALT-PRO: TV en vivo, películas, series, deportes e infantil con reproductor profesional y administración de fuentes autorizadas.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/salt-pro-icon.svg",
    apple: "/icons/salt-pro-icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SALT-PRO",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#060608",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${outfit.variable} ${jakarta.variable}`}>
      <body className="bg-[#060608] text-white antialiased selection:bg-[#E50914] selection:text-white">
        {children}
      <PwaUpdater />
      </body>
    </html>
  );
}
