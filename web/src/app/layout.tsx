import type { Metadata } from "next";
import { Archivo, Barlow_Condensed } from "next/font/google";
import { AntdProvider } from "@/components/providers/AntdProvider";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-archivo",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LH Portas Automáticas",
  description: "LH Portas Automáticas — comercial, produção e financeiro de portas automáticas",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${archivo.variable} ${barlowCondensed.variable}`}>
        <AntdProvider>{children}</AntdProvider>
      </body>
    </html>
  );
}
