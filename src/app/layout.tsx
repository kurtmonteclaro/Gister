import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { WorkspaceShell } from "@/components/workspace/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Workspace overview · Gister", template: "%s · Gister" },
  description: "Ship better code with intelligent code reviews.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <WorkspaceShell>{children}</WorkspaceShell>
      </body>
    </html>
  );
}
