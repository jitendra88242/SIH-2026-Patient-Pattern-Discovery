"use client";

import React from "react";
import { OverviewResponse, EvaluationResponse } from "../types/api";
import { ScrollReveal } from "./ScrollReveal";
import { TrendingUp, CheckCircle, ShieldAlert, Database, HelpCircle } from "lucide-react";

interface MetricMatrixProps {
  overview: OverviewResponse | null;
  evaluation: EvaluationResponse | null;
  loading: boolean;
  error: string | null;
}

function fmt(val: number | null | undefined, digits = 4): string {
  if (val === null || val === undefined || isNaN(val)) return "—";
  return val.toFixed(digits);
}

export function MetricMatrix({ overview, evaluation, loading, error }: MetricMatrixProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)] animate-pulse">
        Loading verified pipeline artifacts from backend API...
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200"
      >
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          <span>Artifact Connection Notice</span>
        </div>
        <p className="mt-1 text-xs">
          {error || "Overview artifacts are currently unavailable from the backend service."}
        </p>
      </div>
    );
  }

  const baselineAri = overview.headline_metrics.baseline_specialty_ari;
  const modelAri = overview.headline_metrics.model_specialty_ari;

  return (
    <section aria-labelledby="metrics-summary-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h2 id="metrics-summary-heading" className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Headline results
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-muted)] mt-1">
            Held-out test notes scored against proxy labels (k=10). Provisional; not clinically validated.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-mono text-[var(--text-muted)]">
          <span className="inline-block h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
          <span>Active Champion: {overview.winning_model}</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Primary Discovery Hero Tile (5 cols) */}
        <ScrollReveal delay={0} className="lg:col-span-5 h-full">
          <div className="rounded-xl border border-teal-200/90 bg-teal-50/50 p-5 dark:border-teal-900/50 dark:bg-teal-950/20 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-teal-800 dark:text-teal-300">
                <span>HELD-OUT AGREEMENT</span>
                <span className="rounded bg-teal-200/60 dark:bg-teal-900/60 px-2 py-0.5 font-mono text-xs font-semibold">
                  Held-out Test Set
                </span>
              </div>

              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-mono text-4xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
                  {fmt(modelAri)}
                </span>
                <span className="text-sm sm:text-base font-semibold text-teal-700 dark:text-teal-400">
                  Specialty ARI (model)
                </span>
              </div>

              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                Agreement with specialty proxy labels: rule baseline <strong>{fmt(baselineAri)}</strong>, clustering model <strong>{fmt(modelAri)}</strong>. Small test sample; see Evaluation for intervals and caveats.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-teal-200/60 dark:border-teal-900/60">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-[var(--text-muted)]">Rule Baseline (k=13)</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{fmt(baselineAri)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-teal-200/50 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-slate-400 dark:bg-slate-600"
                    style={{ width: `${Math.min(100, (baselineAri / 0.15) * 100)}%` }}
                  />
                </div>

                <div className="flex justify-between text-xs font-mono pt-1">
                  <span className="font-semibold text-teal-800 dark:text-teal-300">Unsupervised Model (k=10)</span>
                  <span className="font-bold text-teal-900 dark:text-teal-200">{fmt(modelAri)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-teal-200/50 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
                    style={{ width: `${Math.min(100, (modelAri / 0.15) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Secondary Metric Grid (7 cols) */}
        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
          {/* Specialty ARI */}
          <ScrollReveal delay={60} className="h-full">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-sm flex flex-col justify-between h-full">
              <div className="text-xs sm:text-sm text-[var(--text-muted)] font-semibold">
                Specialty ARI (Test)
              </div>
              <div className="my-2 font-mono text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {fmt(overview.headline_metrics.model_specialty_ari)}
              </div>
              <div className="text-xs sm:text-[13px] text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-2">
                vs. baseline {fmt(overview.headline_metrics.baseline_specialty_ari)}
              </div>
            </div>
          </ScrollReveal>

          {/* Specialty Purity */}
          <ScrollReveal delay={120} className="h-full">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-sm flex flex-col justify-between h-full">
              <div className="text-xs sm:text-sm text-[var(--text-muted)] font-semibold">
                Specialty Majority Purity
              </div>
              <div className="my-2 font-mono text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {fmt(overview.headline_metrics.model_specialty_purity)}
              </div>
              <div className="text-xs sm:text-[13px] text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-2">
                vs. baseline {fmt(overview.headline_metrics.baseline_specialty_purity)}
              </div>
            </div>
          </ScrollReveal>

          {/* Diagnosis-Group ARI */}
          <ScrollReveal delay={180} className="h-full">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-sm flex flex-col justify-between h-full">
              <div className="text-xs sm:text-sm text-[var(--text-muted)] font-semibold">
                Diagnosis-Group Proxy ARI
              </div>
              <div className="my-2 font-mono text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {fmt(overview.headline_metrics.model_dx_ari)}
              </div>
              <div className="text-xs sm:text-[13px] text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-2">
                Provisional proxy evaluation (n=33 test subset)
              </div>
            </div>
          </ScrollReveal>

          {/* Calibrated H6 Cutoff */}
          <ScrollReveal delay={240} className="h-full">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-sm flex flex-col justify-between h-full">
              <div className="text-xs sm:text-sm text-[var(--text-muted)] font-semibold">
                No-confident-match cutoff (H6)
              </div>
              <div className="my-2 font-mono text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {fmt(overview.headline_metrics.h6_no_confident_match_cutoff)}
              </div>
              <div className="text-xs sm:text-[13px] text-[var(--text-secondary)] border-t border-[var(--border-subtle)] pt-2">
                Heuristic: 5th percentile of training similarity. Not a probability or accuracy.
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
