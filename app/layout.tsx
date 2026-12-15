import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "JURISMIND",
  description: "Plataforma de educação jurídica brasileira.",
};

export const viewport: Viewport = {
  themeColor: "#741414",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
