import type { Metadata } from "next";
import Link from "next/link";
import { Amiri, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./tokens.css";
import "./surfaces.css";
import "./controls.css";
import "./quran.css";
import "./motion.css";
import SiteNavigation from "./site-navigation";
import ServiceWorkerRegister from "./service-worker-register";
import VisualEffects from "./visual-effects";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "مستكشف القرآن",
  description: "تطبيق مرجعي للقرآن الكريم مع البحث، السور، والآيات والترجمات.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme="midnight"
      className={`${geistSans.variable} ${geistMono.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="app-shell min-h-full flex flex-col">
        <VisualEffects />
        <SiteNavigation />
        <ServiceWorkerRegister />
        {children}
        <footer className="site-footer mt-auto border-t border-amber-900/10 px-4 py-5 text-center text-sm text-slate-600">
          <Link href="/privacy" className="font-bold text-amber-800 underline-offset-4 hover:underline">
            سياسة الخصوصية · Privacy policy
          </Link>
        </footer>
      </body>
    </html>
  );
}
