import type { Metadata } from "next";
import { TRPCProvider } from "@/trpc/client";
import "@fontsource-variable/archivo";
import "./globals.css";

export const metadata: Metadata = {
  title: "Call Sheet",
  description: "Plan a film shoot and share a clear schedule for scenes and cast calls.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full"><TRPCProvider>{children}</TRPCProvider></body>
    </html>
  );
}
