import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "F1 Search — Race History & 3D Simulations",
  description:
    "Search Formula 1 race history, compare drivers, and watch interactive 3D race simulations powered by real telemetry data.",
  keywords: "Formula 1, F1, race history, driver comparison, 3D simulation, telemetry",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full bg-[#0a0a0f] text-white antialiased">{children}</body>
    </html>
  );
}
