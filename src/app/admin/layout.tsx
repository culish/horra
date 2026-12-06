import type { Metadata } from "next";
import localFont from "next/font/local";
import "../globals.css";

const jakarta = localFont({
  src: "../../fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin Horra" },
  robots: { index: false, follow: false },
};

/** Staff area. Its own root layout: no public header/footer, Bahasa Indonesia only. */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} antialiased`}>
      <body className="min-h-dvh bg-ivory text-charcoal">{children}</body>
    </html>
  );
}
