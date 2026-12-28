import type { Metadata } from "next";
import { ThemeProvider } from "@/components/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "NexNode — Interview Prep & Study Roadmap",
  description:
    "Structured daily interview preparation roadmap, study schedule, and practice tracker.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased bg-[var(--bg-app)] text-[var(--text-primary)] selection:bg-blue-500/20">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
