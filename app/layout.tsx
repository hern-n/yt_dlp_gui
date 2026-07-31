import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "yt-dlp GUI",
  description: "Download videos from YouTube and hundreds of sites",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="bg-surface text-foreground">
      <body className="min-h-dvh flex flex-col antialiased">{children}</body>
    </html>
  );
}
