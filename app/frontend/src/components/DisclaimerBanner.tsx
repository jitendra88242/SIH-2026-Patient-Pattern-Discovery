"use client";

import React from "react";
import { AlertTriangle, ShieldCheck } from "lucide-react";

export function DisclaimerBanner() {
  return (
    <div className="w-full bg-amber-500/10 border-b border-amber-500/30 text-amber-900 px-4 py-2.5 text-xs sm:text-sm font-medium">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>RESEARCH PROTOTYPE ONLY:</strong> Exploratory clinical pattern discovery, NOT a diagnostic system. Out of scope: disease prediction, diagnosis, triage, or clinical claims. MTSamples data contains allopathic notes without AYUSH clinical concepts.
          </span>
        </div>
        <div className="hidden md:flex items-center gap-1.5 text-xs bg-amber-200/50 text-amber-800 px-2 py-0.5 rounded border border-amber-300">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Privacy Guaranteed: No text persisted</span>
        </div>
      </div>
    </div>
  );
}

