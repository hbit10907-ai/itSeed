import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "資輔長培訓 Dashboard",
  description: "六大區資輔長推派與基礎課完訓統計",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body className="antialiased">{children}</body>
    </html>
  );
}
