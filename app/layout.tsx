import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ELAYEN — Празнична селекция",
  description: "Празнична селекция ELAYEN — стилни визии и специални моменти.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bg" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#f7f5f0] text-[#20201d] christmas-season">
        <WishlistProvider>
          <CartProvider>
            <div className="christmas-snowfall" aria-hidden="true">
              <i>❄</i><i>❅</i><i>✻</i><i>❄</i><i>❅</i><i>✧</i><i>❄</i><i>✻</i><i>❅</i><i>❄</i><i>✧</i><i>❅</i><i>❄</i><i>✻</i><i>❅</i><i>❄</i><i>✧</i><i>❅</i>
            </div>
            <div className="christmas-announcement" role="note" aria-label="Празнично послание">
              <span className="christmas-announcement-star" aria-hidden="true">✦</span>
              <span>ПРАЗНИЧЕН СЕЗОН В ELAYEN</span>
              <span className="christmas-announcement-divider" aria-hidden="true">·</span>
              <span>Подарете стил. Споделете топлина.</span>
              <span className="christmas-announcement-star" aria-hidden="true">✦</span>
            </div>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </CartProvider>
        </WishlistProvider>
      </body>
    </html>
  );
}