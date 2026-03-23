import { AuthProvider } from "@workspace/auth/client";
import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";

import "@workspace/ui/globals.css";
import { Providers } from "@/components/providers";

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Paycheck Planner",
  description: "Plan and allocate your paychecks",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthProvider>
      <html lang="en" suppressHydrationWarning>
        <body className={`${fontMono.variable} font-mono antialiased`}>
          <Providers>{children}</Providers>
        </body>
      </html>
    </AuthProvider>
  );
}
