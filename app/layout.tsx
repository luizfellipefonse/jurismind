import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JURISMIND — Pense Direito. Domine o Conhecimento.",
  description: "Plataforma de educação jurídica brasileira.",
  themeColor: "#741414"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
