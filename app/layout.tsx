import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NEON HARBOR: Palm City Stories",
  description: "A tropical open-world crime adventure.",
  applicationName: "NEON HARBOR",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "NEON HARBOR" },
  manifest: "/manifest.webmanifest"
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#07131d"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
