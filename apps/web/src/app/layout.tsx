import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Mic } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScopeProof — Voice Quality & Contract Layer",
  description: "Pre-TTS voice validation layer that enforces client contracts on live voice calls."
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased text-slate-900 flex flex-col min-h-screen">
        {/* Top Navigation Bar */}
        <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md sticky top-0 z-50 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center space-x-3">
              <div className="h-9 w-9 rounded-xl bg-cyan-50 border border-cyan-200/80 flex items-center justify-center text-cyan-700">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="font-semibold text-lg tracking-tight text-slate-900">
                  ScopeProof
                </span>
                <span className="block text-[11px] text-slate-500 font-normal">
                  Voice contract &amp; Pre-TTS quality layer
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center space-x-1 text-sm font-medium">
              <Link
                href="/"
                className="px-3.5 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors"
              >
                Scopes &amp; Rules
              </Link>
              <Link
                href="/runs"
                className="px-3.5 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors"
              >
                Test Runs
              </Link>
              <Link
                href="/reviews"
                className="px-3.5 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors flex items-center gap-1.5"
              >
                Review Queue
                <span className="h-2 w-2 rounded-full bg-amber-500"></span>
              </Link>
              <Link
                href="/live"
                className="px-3.5 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 transition-colors"
              >
                Live Transcript
              </Link>
            </nav>
          </div>

          <div className="flex items-center space-x-3 text-xs">
            <Link
              href="/browser-call"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-medium shadow-sm transition-colors"
            >
              <Mic className="w-3.5 h-3.5" />
              Talk to Agent
            </Link>

            <div className="hidden sm:block border border-slate-200 bg-slate-50 rounded-full px-3 py-1.5 text-slate-600 font-medium">
              Apex Staffing Agency
            </div>
          </div>
        </header>

        {/* Page Main Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto p-6 md:p-8">
          {children}
        </main>

        <footer className="border-t border-slate-200/70 py-4 text-center text-xs text-slate-500">
          ScopeProof &copy; 2026 &mdash; Sarvam AI Voice &bull; Groq Inference &bull; PostgreSQL
        </footer>
      </body>
    </html>
  );
}
