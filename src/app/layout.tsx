import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import { site } from "@/shared/config/site";
import { SessionProvider } from "@/shared/lib/auth/SessionProvider";
import "@/styles/globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  // Base para volver absolutas las URLs relativas de canonical y Open Graph de cada página.
  metadataBase: new URL(site.url),
  title: "Calidoc — Encuentra a tu médico ideal",
  description:
    "Agenda consultas virtuales o presenciales con especialistas de confianza, de forma sencilla y rápida.",
  // Sin `alternates.canonical` aquí: se heredaría y todas las páginas apuntarían al home.
  openGraph: { type: "website", siteName: site.name, locale: site.locale },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${interTight.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
