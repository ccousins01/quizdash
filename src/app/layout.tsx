import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QuizDash",
  description: "Free Kahoot-style quiz platform for course study",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen`}
      >
        <nav className="border-b border-white/10 bg-black/30 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-2xl font-bold text-white">
              <span className="text-kahoot-purple">Quiz</span>Dash
            </Link>
            <div className="flex items-center gap-4">
              <Link
                href="/quiz/create"
                className="rounded-lg bg-kahoot-purple px-4 py-2 text-sm font-semibold text-white transition hover:bg-kahoot-purple/80"
              >
                Create Quiz
              </Link>
              <Link
                href="/live/join"
                className="rounded-lg border border-kahoot-green bg-kahoot-green/10 px-4 py-2 text-sm font-semibold text-kahoot-green transition hover:bg-kahoot-green/20"
              >
                Join Game
              </Link>
            </div>
          </div>
        </nav>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
