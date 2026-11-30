import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "../components/Navbar";
import { ShieldCheck, ExternalLink, AlertTriangle } from "lucide-react";

export const metadata: Metadata = {
  title: "SIH26047 · Patient Presentation Pattern Discovery",
  description:
    "Unsupervised clinical presentation archetype discovery using TF-IDF and SVD latent geometry on structured patient histories. Ministry of Ayush / SIH 2026.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var t = localStorage.getItem('theme');
                var m = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (t === 'dark' || (!t && m)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-[var(--canvas)] text-[var(--text-primary)] antialiased transition-colors duration-200">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>

        {/* Global Research Footer & Regulatory Disclaimers */}
        <footer className="mt-20 border-t border-[var(--border-subtle)] bg-[var(--surface)] py-12 transition-colors duration-200">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Dedicated Research Limitations Card */}
            <div className="rounded-xl border border-amber-300/40 bg-amber-50/50 p-4 sm:p-5 dark:border-amber-900/30 dark:bg-amber-950/20 text-xs sm:text-sm text-amber-950 dark:text-amber-200 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Exploratory Decision Support Prototype — Research Notice & Clinical Scope</span>
              </div>
              <p className="leading-relaxed text-xs sm:text-sm text-[var(--text-secondary)]">
                This software is an investigational unsupervised presentation pattern discovery tool developed for Smart India Hackathon (Problem ID: <strong>SIH26047</strong>, Ministry of Ayush).
                It is <strong>NOT</strong> a medical diagnostic system, triage device, or treatment recommendation platform.
                Reported cosine similarity scores quantify geometric vector alignment in a learned 30-dimensional SVD presentation space and <strong>never</strong> represent diagnostic probability, disease likelihood, or clinical confidence.
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 font-mono text-xs text-[var(--text-muted)]">
                <span>Dataset: MTSamples (1,678 usable allopathic histories)</span>
                <span>•</span>
                <span>Active Model: tfidf_svd_30_kmeans_k_10</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-400 font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Zero Free-Text Persistence (Ephemeral Component Memory Only)
                </span>
              </div>
            </div>

            {/* Institutional Metadata & Provenance */}
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between text-xs sm:text-sm text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-6">
              <div className="space-y-1">
                <p className="font-bold text-sm sm:text-base text-[var(--text-primary)]">
                  SIH26047 · Presentation Pattern Discovery in Structured Patient Histories
                </p>
                <p>
                  Ministry of Ayush · Smart India Hackathon 2026 Research Deliverable
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                <a
                  href="https://github.com/jitendra88242/SIH-2026-Patient-Pattern-Discovery"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-teal-700 dark:hover:text-teal-400 transition"
                >
                  <span>GitHub Repository</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                <span>•</span>
                <span className="font-mono text-xs">Branch: feature/single-page-premium-dashboard</span>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
