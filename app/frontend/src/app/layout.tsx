import type { Metadata } from "next";
import "./globals.css";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import { Navbar } from "../components/Navbar";

export const metadata: Metadata = {
  title: "SIH26047 Patient Presentation Pattern Discovery",
  description: "Exploratory decision-support prototype for recurring presentation pattern discovery in patient histories.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <DisclaimerBanner />
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-slate-700">SIH26047 Ministry of Ayush &bull; Patient Presentation Pattern Discovery</p>
              <p>Exploratory research prototype. Metrics are shown only where loaded from backend evaluation artifacts.</p>
            </div>
            <div className="text-right">
              <p className="text-amber-700 font-medium">Non-diagnostic exploratory prototype. Make no clinical decisions based solely on this tool.</p>
              <p>Dataset and evaluation claims require independent verification.</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

