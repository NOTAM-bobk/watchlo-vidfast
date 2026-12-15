import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import SiteHeader from "./components/SiteHeader";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Watchlo VF — movies, series and anime",
  description:
    "Browse movies, TV series and anime, then watch through VidFast. Includes a proxy route for blocked networks.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${dmSans.variable}`}>
      <body className="min-h-screen bg-ink text-cream antialiased">
        <SiteHeader />
        <main>{children}</main>
        <footer className="mt-24 border-t border-line/70">
          <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>
              Watchlo VF plays media through third-party providers. It does not host any video.
            </p>
            <p>Metadata from TMDB and AniList.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
