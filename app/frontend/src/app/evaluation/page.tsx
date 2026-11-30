"use client";

import React, { useEffect, useState } from "react";
import { fetchEvaluation } from "../../lib/api";
import { EvaluationResponse } from "../../types/api";
import { BenchmarkSuite } from "../../components/BenchmarkSuite";
import { ShieldAlert, FileCheck, CheckCircle2 } from "lucide-react";

export default function EvaluationPage() {
  const [data, setData] = useState<EvaluationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchEvaluation()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Evaluation API unavailable"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--text-muted)] animate-pulse">
        Loading empirical evaluation artifacts from backend service...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
      >
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          <span>Evaluation Artifacts Notice</span>
        </div>
        <p className="mt-1">
          {error || "No evaluation data returned from the backend. Offline sample metrics are strictly suppressed."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="border-b border-[var(--border-subtle)] pb-4 space-y-1">
        <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
          <span className="font-semibold text-teal-800 dark:text-teal-400">SIH26047</span>
          <span>·</span>
          <span>Preregistered Scientific Benchmark Suite</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
          Empirical Model Evaluation & Uncertainty
        </h1>
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[var(--text-muted)] pt-1">
          <span>Run Mode: {data.manifest.run_mode}</span>
          <span>·</span>
          <span className="truncate max-w-md">Preregistration Hash: {data.manifest.preregistration_hash}</span>
        </div>
      </div>

      <BenchmarkSuite evaluation={data} loading={false} />
    </div>
  );
}
