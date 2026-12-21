import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import { SessionProvider } from "@/shared/lib/auth/SessionProvider";
import "@/styles/globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Calidoc — Encuentra a tu médico ideal",
  description:
    "Agenda consultas virtuales o presenciales con especialistas de confianza, de forma sencilla y rápida.",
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
