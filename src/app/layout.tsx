import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LIN Crystal Jewelry",
  description: "Custom crystal bracelet DIY studio with bead selection, pricing and WhatsApp ordering.",
  icons: {
    icon: "/lin-logo.png",
    apple: "/lin-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
