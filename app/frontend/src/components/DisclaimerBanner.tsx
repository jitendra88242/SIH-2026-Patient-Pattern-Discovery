"use client";

import React from "react";
import { AlertCircle, ShieldCheck } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <aside
      role="note"
      aria-label="Clinical Research Disclaimer"
      className="w-full border-b border-amber-200/90 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 sm:px-4">
        <div className="flex items-start sm:items-center gap-2">
          <AlertCircle className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="leading-relaxed">
            <span className="font-semibold">Research Decision Support Prototype:</span> Exploratory unsupervised presentation pattern discovery. Not a medical diagnostic system. Similarity scores represent geometric angles in latent space, not clinical probability. MTSamples corpus contains allopathic records without AYUSH-specific longitudinal parameters.
          </p>
        </div>
        <div className="inline-flex shrink-0 items-center gap-1.5 rounded border border-amber-300/70 bg-amber-100/70 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-900/40 dark:text-amber-200">
          <ShieldCheck className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
          <span>Zero Client Persistence</span>
        </div>
      </div>
    </aside>
  );
}
