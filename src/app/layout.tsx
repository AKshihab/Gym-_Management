import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/site";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Natural Fitness Gym | Train hard. Stay natural.",
    template: "%s | Natural Fitness Gym",
  },
  description:
    "Strength, cardio and coached training for people who build their bodies without shortcuts. Monthly and long-term memberships in BDT.",
  applicationName: "Natural Fitness Gym",
  openGraph: {
    type: "website",
    siteName: "Natural Fitness Gym",
    locale: "en_BD",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
