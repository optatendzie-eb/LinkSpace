import "./globals.css";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = { title: "LinkSpace – Tous vos liens, une seule page", description: "Créez votre page professionnelle, QR code et statistiques inclus." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("th");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme:dark)").matches))document.documentElement.classList.add("dark")}catch(e){}` }} /></head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
