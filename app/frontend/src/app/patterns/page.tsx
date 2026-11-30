"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Layers, Search, ArrowRight, Tag, Users, CheckCircle2, Stethoscope, ChevronRight } from "lucide-react";
import { fetchPatterns } from "../../lib/api";
import { PatternProfile } from "../../types/api";

export default function PatternsPage() {
  const [patterns, setPatterns] = useState<PatternProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedPattern, setSelectedPattern] = useState<PatternProfile | null>(null);

  useEffect(() => {
    fetchPatterns()
      .then((res) => {
        setPatterns(res.patterns || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to load patterns from the API.");
        setLoading(false);
      });
  }, []);

  const filtered = patterns.filter((p) => {
    const q = search.toLowerCase();
    const nameMatch = p.display_name.toLowerCase().includes(q);
    const termMatch = p.top_terms.some((t) => t.toLowerCase().includes(q));
    return nameMatch || termMatch;
  });

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
            <span className="font-semibold text-teal-800 dark:text-teal-400">SIH26047</span>
            <span>·</span>
            <span>Unsupervised Clustering (k=10 Archetypes)</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
            Discovered Patient Presentation Patterns
          </h1>
          <p className="text-[var(--text-secondary)] text-xs mt-1 max-w-2xl">
            Recurring presentation archetypes discovered from structured patient histories (Chief Complaint + HPI + ROS) using TF-IDF and 30-dimensional SVD latent geometry.
          </p>
        </div>

        <Link
          href="/new-case"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs shadow-sm transition-colors shrink-0 dark:bg-teal-600 dark:hover:bg-teal-500 dark:text-slate-950"
        >
          <Stethoscope className="w-3.5 h-3.5" />
          <span>Intake New Case</span>
        </Link>
      </div>

      {loading && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--text-muted)] animate-pulse">
          Loading patterns from the API...
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          Pattern data unavailable: {error}. No offline synthetic fallback is displayed.
        </div>
      )}

      {!loading && !error && patterns.length === 0 && (
        <p className="text-xs text-[var(--text-muted)]">The API returned zero pattern profiles.</p>
      )}

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by term (e.g. dyspnea, pain, fever, cough)..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-[var(--surface)] border border-[var(--border-default)] rounded-md focus:outline-none focus:ring-1 focus:ring-teal-600 focus:border-teal-600 text-[var(--text-primary)] placeholder-[var(--text-faint)]"
        />
      </div>

      {/* Patterns Grid */}
      {!loading && !error && patterns.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((pattern) => {
            const size = pattern.train_size ?? pattern.cluster_train_size ?? 0;
            const fraction = pattern.train_fraction ?? pattern.cluster_train_fraction ?? 0;
            const exemplars = pattern.exemplar_row_ids ?? pattern.exemplar_note_ids ?? [];

            return (
              <div
                key={pattern.pattern_id}
                className="bg-[var(--surface)] rounded-xl border border-[var(--border-subtle)] p-5 shadow-sm hover:border-[var(--border-default)] transition-colors flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 text-xs">
                    <span className="font-mono font-bold text-teal-800 dark:text-teal-400">
                      PATTERN {pattern.pattern_id + 1}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {size} notes ({(fraction * 100).toFixed(1)}%)
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[var(--text-primary)] leading-snug">
                    {pattern.display_name}
                  </h3>

                  <div className="flex flex-wrap gap-1">
                    {pattern.top_terms.slice(0, 6).map((term) => (
                      <span
                        key={term}
                        className="rounded bg-[var(--canvas-subtle)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] font-mono"
                      >
                        {term}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)] space-y-2">
                  {exemplars.length > 0 && (
                    <div className="font-mono text-[10px] text-[var(--text-faint)]">
                      Exemplar Note IDs: {exemplars.slice(0, 3).join(", ")}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedPattern(pattern)}
                    className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded bg-[var(--canvas-subtle)] hover:bg-[var(--surface)] text-[11px] font-semibold text-[var(--text-secondary)] border border-[var(--border-subtle)] transition"
                  >
                    <span>View Cluster Details</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Pattern Modal */}
      {selectedPattern && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedPattern(null)}
        >
          <div
            className="bg-[var(--surface)] max-w-xl w-full rounded-2xl border border-[var(--border-default)] p-6 shadow-xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <span className="font-mono text-teal-800 dark:text-teal-400 font-bold">
                  PATTERN {selectedPattern.pattern_id + 1}
                </span>
                <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">
                  {selectedPattern.display_name}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPattern(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="block font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider">
                  Top Defining Clinical Terms (TF-IDF)
                </span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {selectedPattern.top_terms.map((t) => (
                    <span
                      key={t}
                      className="rounded bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 px-2 py-0.5 font-mono text-teal-900 dark:text-teal-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {selectedPattern.dominant_specialties && selectedPattern.dominant_specialties.length > 0 && (
                <div>
                  <span className="block font-mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider">
                    Observed Specialty Distribution
                  </span>
                  <div className="mt-1 space-y-1">
                    {selectedPattern.dominant_specialties.map((s) => (
                      <div key={s.specialty} className="flex justify-between border-b border-[var(--border-subtle)] py-1">
                        <span className="text-[var(--text-secondary)]">{s.specialty}</span>
                        <span className="font-mono font-semibold">
                          {s.count} notes ({(s.fraction * 100).toFixed(1)}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end">
              <button
                onClick={() => setSelectedPattern(null)}
                className="px-4 py-1.5 rounded bg-slate-900 text-white font-semibold dark:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
