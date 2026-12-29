import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "SafariCargo (Demo) — East Africa Road Freight & Logistics",
    template: "%s | SafariCargo (Demo)",
  },
  description:
    "Full truckload, less-than-truckload, customs document support, and real-time shipment tracking across Kenya, Uganda, Tanzania, Rwanda, Burundi, and South Sudan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body className="min-h-svh antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-button)] focus:bg-[var(--color-orange)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[var(--color-navy)]"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
