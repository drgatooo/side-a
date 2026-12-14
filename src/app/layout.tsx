import type { Metadata } from "next";
import { Inter, Momo_Signature, Playfair_Display } from "next/font/google";
import "material-symbols/rounded.css";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

const momoSignature = Momo_Signature({
  weight: "400",
  variable: "--font-momo-signature",
  subsets: ["latin"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "SideA",
  description: "Crea y comparte mixtapes digitales en casete.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "SideA — Mixtapes digitales en casete",
    description: "Crea, personaliza y comparte cintas musicales con dedicatoria.",
    siteName: "SideA",
    type: "website",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "SideA",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "SideA — Mixtapes digitales en casete",
    description: "Crea, personaliza y comparte cintas musicales con dedicatoria.",
    images: ["/logo.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${playfair.variable} ${momoSignature.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
