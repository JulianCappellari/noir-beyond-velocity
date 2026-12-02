import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Geist } from "next/font/google";
import "./globals.css";

const display = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-barlow", display: "swap" });
const body = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const metadata: Metadata = {
  title: "NOIR NØ1 — Beyond Velocity",
  description:
    "A cinematic launch experience for NOIR NØ1, a fictional electric hypercar. Scroll through light, speed and engineering, then configure your own.",
  openGraph: { title: "NOIR NØ1 — Beyond Velocity", description: "A fictional hypercar. A very real launch experience.", images: ["/assets/noir/hero/awakening-poster.webp"], type: "website" },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { themeColor: "#0b0c0f", colorScheme: "dark", width: "device-width", initialScale: 1 };

/* Runs before first paint: flags JS, enables the dark intro only when motion is allowed,
   and removes it again after 5 s if the app never boots (so the page can never stay black). */
const boot = `(function(){try{var d=document.documentElement;d.classList.add('js');var off=false;try{off=sessionStorage.getItem('noir.motion')==='off'}catch(e){}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!off){d.classList.add('cinema');setTimeout(function(){if(!window.__noirReady)d.classList.remove('cinema')},5000)}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
