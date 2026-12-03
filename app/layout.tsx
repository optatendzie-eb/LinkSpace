import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";

const font = Manrope({ subsets: ["latin"], variable: "--font-sans" });
export const metadata: Metadata = { title: "LinkSpace – Une page pour tous vos liens", description: "Créez votre page personnelle, partagez une seule adresse et suivez les clics." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("th");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme:dark)").matches))document.documentElement.classList.add("dark")}catch(e){}` }} /></head>
      <body className={`${font.variable} font-sans`}>{children}</body>
    </html>
  );
}
