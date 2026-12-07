import type { Metadata } from "next";
import { messages } from "@/constants/messages";
import "./globals.css";

export const metadata: Metadata = {
  title: messages.app.name,
  description: messages.app.disclaimer,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
