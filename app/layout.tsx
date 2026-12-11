import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import VisitorTracker from "@/components/VisitorTracker";
import PWARegister from "@/components/PWARegister";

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
  title: "ELAYEN — Modern Essentials",
  description: "Подбрана мода с изчистен дизайн, характер и внимание към детайла.",
  applicationName: "ELAYEN",
  appleWebApp: { capable: true, title: "ELAYEN", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: { icon: "/elayen-app-icon.svg", apple: "/elayen-app-icon.svg" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const tidioKey = process.env.NEXT_PUBLIC_TIDIO_KEY;

  return (
    <html lang="bg" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#f7f5f0] text-[#20201d]">
        <PWARegister />
        <VisitorTracker />
        <WishlistProvider>
          <CartProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </CartProvider>
        </WishlistProvider>
        {tidioKey ? (
          <Script
            src={`https://code.tidio.co/${tidioKey}.js`}
            strategy="lazyOnload"
          />
        ) : null}
      </body>
    </html>
  );
}
