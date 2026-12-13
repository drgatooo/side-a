import type { Metadata } from "next";
import { Inter, Momo_Signature, Playfair_Display } from "next/font/google";
import "material-symbols/outlined.css";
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

export const metadata: Metadata = {
  title: "SideA",
  description: "Crea y comparte mixtapes digitales en casete.",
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
