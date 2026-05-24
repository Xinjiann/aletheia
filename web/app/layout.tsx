import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aletheia — See the world through every language",
  description:
    "Aletheia searches across languages, clusters viewpoints, and shows you the full shape of any global debate — not just what the algorithm wants you to see.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
