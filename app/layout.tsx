import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Burger House | Delivery Tracker",
  description: "A simple mobile-first delivery tracker for Burger House.",
  applicationName: "Burger Delivery Tracker",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Deliveries" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#641b18",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
