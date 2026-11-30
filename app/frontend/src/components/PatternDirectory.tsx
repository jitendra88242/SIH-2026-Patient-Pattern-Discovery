"use client";

import React, { useMemo, useState } from "react";
import { PatternProfile } from "../types/api";
import { ScrollReveal } from "./ScrollReveal";
import { Search, ChevronDown, ChevronUp, Layers, Users, Stethoscope, Tag, X } from "lucide-react";

interface PatternDirectoryProps {
  patterns: PatternProfile[];
  loading: boolean;
}

export function PatternDirectory({ patterns, loading }: PatternDirectoryProps) {
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return patterns;
    return patterns.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        p.top_terms.some((t) => t.toLowerCase().includes(q))
    );
  }, [patterns, query]);

  const toggleExpand = (id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="patterns" aria-labelledby="patterns-heading" className="space-y-6 scroll-mt-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              <Layers className="h-3.5 w-3.5" />
            </span>
            <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
              04 · Discovered Clinical Archetypes
            </span>
          </div>
          <h2 id="patterns-heading" className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Discovered Presentation Patterns (k=10)
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            10 recurring presentation archetypes discovered via unsupervised TF-IDF and truncated SVD-30 latent decomposition.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by term or title..."
            className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--surface)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-faint)] focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2.5 top-2.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Clear pattern filter"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-default)] p-8 text-center text-xs text-[var(--text-muted)]">
          No clinical patterns match &ldquo;{query}&rdquo;. Clear your search query to view all 10 archetypes.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p, idx) => {
            const isExpanded = expandedId === p.pattern_id;
            const size = p.train_size ?? p.cluster_train_size ?? 0;
            const fraction = p.train_fraction ?? p.cluster_train_fraction ?? 0;

            return (
              <ScrollReveal
                key={p.pattern_id}
                delay={(idx % 6) * 60}
                className="h-full"
              >
                <div
                  className={`rounded-2xl border transition-all duration-150 ${
                    isExpanded
                      ? "border-teal-500 bg-[var(--surface)] shadow-md ring-1 ring-teal-500/20"
                      : "border-[var(--border-default)] bg-[var(--surface)] hover:border-teal-600/50 shadow-sm"
                  } p-5 sm:p-6 flex flex-col justify-between h-full`}
                >
                  <div>
                    {/* Card Header with 14px note count */}
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                      <span className="font-mono text-xs sm:text-sm font-bold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
                        PATTERN #{p.pattern_id + 1}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[var(--text-muted)]">
                        {size} notes ({(fraction * 100).toFixed(1)}%)
                      </span>
                    </div>

                    {/* Cluster size progress bar */}
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--canvas-subtle)]">
                      <div
                        className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
                        style={{ width: `${Math.min(100, fraction * 100 * 3)}%` }}
                      />
                    </div>

                    {/* Pattern Title: 18-20px */}
                    <h3 className="mt-4 text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
                      {p.display_name}
                    </h3>

                    {/* Top terms in this cluster: 15-16px keywords */}
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
                          Top terms in this cluster
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {p.top_terms.slice(0, 6).map((term) => (
                          <span
                            key={term}
                            className="rounded-lg bg-[var(--canvas-subtle)] border border-[var(--border-default)] px-3 py-1 text-[15px] sm:text-base text-[var(--text-primary)] font-medium leading-relaxed transition hover:border-teal-500"
                          >
                            {term}
                          </span>
                        ))}
                      </div>

                      <p className="text-[11px] text-[var(--text-muted)] leading-relaxed pt-1">
                        These keywords represent the characteristic terms most strongly associated with notes discovered in this cluster.
                      </p>
                    </div>
                  </div>

                  {/* Expanded Details Drawer */}
                  {isExpanded && (
                    <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] space-y-3.5 text-xs">
                      {p.dominant_specialties && p.dominant_specialties.length > 0 && (
                        <div>
                          <span className="block font-mono text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                            Dominant Specialties (Observed)
                          </span>
                          <div className="mt-1.5 space-y-1">
                            {p.dominant_specialties.slice(0, 3).map((s) => (
                              <div key={s.specialty} className="flex justify-between text-xs">
                                <span className="truncate text-[var(--text-secondary)]">{s.specialty}</span>
                                <span className="font-mono font-medium text-[var(--text-muted)]">
                                  {(s.fraction * 100).toFixed(0)}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {p.mapped_dx_groups && p.mapped_dx_groups.length > 0 && (
                        <div>
                          <span className="block font-mono text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                            Mapped Diagnosis Proxies
                          </span>
                          <div className="mt-1.5 space-y-1">
                            {p.mapped_dx_groups.slice(0, 3).map((d) => (
                              <div key={d.dx_group} className="flex justify-between text-xs">
                                <span className="truncate text-[var(--text-secondary)]">{d.dx_group}</span>
                                <span className="font-mono font-medium text-[var(--text-muted)]">
                                  {(d.fraction * 100).toFixed(0)}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {p.exemplar_note_ids && p.exemplar_note_ids.length > 0 && (
                        <div className="font-mono text-[11px] text-[var(--text-faint)] pt-1">
                          Exemplars: {p.exemplar_note_ids.slice(0, 4).join(", ")}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Expand Toggle Button */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(p.pattern_id)}
                    className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--canvas-subtle)] py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)] hover:border-teal-500 transition"
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <>
                        <span>Collapse Profile</span>
                        <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        <span>Inspect Profile</span>
                        <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
