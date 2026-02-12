import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bluesky POV - Peek Through A Lib's Feed",
  description:
    "Enter a public Bluesky handle and see an approximation of their timeline based on who they follow.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}