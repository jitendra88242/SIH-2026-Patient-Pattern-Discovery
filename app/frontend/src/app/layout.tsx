import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "../components/Navbar";

export const metadata: Metadata = {
  title: "SIH26047 | Presentation Pattern Discovery",
  description: "Exploratory research dashboard for unsupervised presentation pattern discovery.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="min-h-screen bg-[#f4f7f8] text-slate-900 antialiased">
    <Navbar />
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    <footer className="border-t border-slate-200 bg-white py-7">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-xs text-slate-500 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div><p className="font-bold text-slate-800">SIH26047 · Patient Presentation Pattern Discovery</p><p className="mt-1">Exploratory research prototype · Backend-sourced metrics and pattern profiles.</p></div>
        <p className="max-w-xl leading-5 lg:text-right">Non-diagnostic research tool. Do not use for clinical decisions. MTSamples contains allopathic transcription samples and is not an AYUSH longitudinal patient-history dataset.</p>
      </div>
    </footer>
  </body></html>;
}
