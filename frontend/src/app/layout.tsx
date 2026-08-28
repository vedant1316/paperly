import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Paperly - Collaborative Doc Editor",
  description: "Lightweight, collaborative document editor built with Next.js and FastAPI",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
