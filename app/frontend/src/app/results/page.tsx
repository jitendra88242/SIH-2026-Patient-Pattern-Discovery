"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Info,
  Tag,
  HelpCircle,
  ShieldAlert,
} from "lucide-react";
import { MatchResponse } from "../../types/api";

export default function ResultsPage() {
  const [result, setResult] = useState<MatchResponse | null>(null);

  useEffect(() => {
    const rawResult = sessionStorage.getItem("last_match_result");
    if (rawResult) {
      try {
        setResult(JSON.parse(rawResult));
      } catch (e) {
        console.error("Failed to parse stored match result", e);
      }
    }
  }, []);

  if (!result) {
    return (
      <div className="max-w-2xl mx-auto bg-[var(--surface)] rounded-xl border border-[var(--border-subtle)] p-8 space-y-4 text-center">
        <h1 className="text-lg font-bold text-[var(--text-primary)]">No Active Match Result Available</h1>
        <p className="text-xs text-[var(--text-secondary)]">
          This view displays the ephemeral latent geometry calculated by the matching service. Submit an encounter note via the Case Intake workstation first.
        </p>
        <Link
          href="/new-case"
          className="inline-flex items-center px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shadow-sm transition dark:bg-teal-600 dark:hover:bg-teal-500 dark:text-slate-950"
        >
          Go to Case Intake
        </Link>
      </div>
    );
  }

  const res = result;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Navigation header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <Link
          href="/new-case"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Intake Another Case</span>
        </Link>
        <span className="text-[11px] text-[var(--text-muted)] font-mono">
          Model: {res.model_metadata.run_id}
        </span>
      </div>

      {/* Match Status Card */}
      <div className="bg-[var(--surface)] rounded-xl border border-[var(--border-subtle)] p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-mono text-xs font-semibold ${res.is_confident_match
                    ? "bg-teal-100 text-teal-900 border border-teal-200 dark:bg-teal-950/80 dark:text-teal-200 dark:border-teal-800"
                    : "bg-amber-100 text-amber-900 border border-amber-200 dark:bg-amber-950/80 dark:text-amber-200 dark:border-amber-800"
                  }`}
              >
                {res.is_confident_match ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                )}
                <span>
                  {res.is_confident_match ? "Confident Archetype Match" : "Low Cosine Similarity"}
                </span>
              </span>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                (Cutoff: {res.h6_calibration_cutoff.toFixed(4)})
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
              {res.top_patterns[0]?.display_name || "Archetype Match"}
            </h1>
          </div>

          <div className="text-right sm:border-l sm:border-[var(--border-subtle)] sm:pl-6 space-y-0.5">
            <div className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
              Geometric Cosine Similarity
            </div>
            <div className="text-3xl font-extrabold text-teal-800 dark:text-teal-400 font-mono tabular-nums">
              {res.best_cosine_similarity.toFixed(4)}
            </div>
            <div className="text-[11px] font-mono text-[var(--text-faint)]">
              Margin over rank 2: +{res.similarity_margin.toFixed(4)}
            </div>
          </div>
        </div>

        {/* Scientific Metric Clarification Note */}
        <div className="p-3 bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] rounded-lg text-xs text-[var(--text-secondary)] space-y-1">
          <div className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>Mathematical Interpretation</span>
          </div>
          <p className="leading-relaxed">
            The metric above represents the <strong>geometric cosine similarity</strong> between the patient history and the cluster centroid in 30-dimensional SVD latent feature space. It is strictly an angular distance metric and <em>NOT</em> a clinical diagnostic probability, triage tier, or disease confirmation.
          </p>
        </div>
      </div>

      {/* Top 3 Ranked Presentation Patterns */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Top-3 Closest Discovered Presentation Patterns
        </h2>

        <div className="space-y-3">
          {res.top_patterns.map((p) => {
            const isRank1 = p.rank === 1;
            return (
              <div
                key={p.pattern_id}
                className={`bg-[var(--surface)] rounded-xl border p-5 shadow-sm space-y-3 transition-colors ${isRank1 ? "border-teal-500 ring-1 ring-teal-500/20" : "border-[var(--border-subtle)]"
                  }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${isRank1
                          ? "bg-teal-700 text-white dark:bg-teal-600 dark:text-slate-950"
                          : "bg-[var(--canvas-subtle)] text-[var(--text-secondary)]"
                        }`}
                    >
                      RANK {p.rank}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {p.display_name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {p.cluster_train_size} notes ({(p.cluster_train_fraction * 100).toFixed(1)}%)
                    </span>
                    <span className="text-sm font-bold text-teal-800 dark:text-teal-300">
                      {p.cosine_similarity.toFixed(4)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {/* Matched Terms */}
                  <div className="bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] rounded-lg p-3 space-y-1">
                    <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
                      Matched Presentation Terms in Input
                    </span>
                    {p.matched_terms.length > 0 ? (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {p.matched_terms.map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 rounded text-[11px] font-mono bg-teal-100 dark:bg-teal-950/60 text-teal-900 dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--text-faint)] italic">No direct dictionary tokens in top terms.</p>
                    )}
                  </div>

                  {/* Corpus Frequent Unentered Terms */}
                  <div className="bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] rounded-lg p-3 space-y-1">
                    <span className="block text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
                      Cluster-Defining Inquiry Prompts
                    </span>
                    {p.corpus_frequent_unentered_terms.length > 0 ? (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {p.corpus_frequent_unentered_terms.slice(0, 5).map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--text-faint)] italic">All defining terms were detected.</p>
                    )}
                  </div>
                </div>

                <div className="text-[11px] text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                  <span>
                    Exemplar Note IDs:{" "}
                    <span className="font-mono text-[var(--text-primary)]">
                      {p.exemplar_note_ids.slice(0, 4).join(", ")}
                    </span>
                  </span>
                  <Link
                    href="/patterns"
                    className="text-teal-700 hover:text-teal-800 font-semibold text-xs dark:text-teal-400"
                  >
                    View All Archetypes &rarr;
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Disclaimer Card */}
      <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-950 dark:bg-amber-950/20 dark:border-amber-900/50 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">Investigational Decision Support Notice</p>
          <p className="leading-relaxed">{res.disclaimer}</p>
        </div>
      </div>
    </div>
  );
}
