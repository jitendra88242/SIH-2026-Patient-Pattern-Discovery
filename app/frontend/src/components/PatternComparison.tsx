"use client";

import React, { useState } from "react";
import { PatternProfile } from "../types/api";
import { ScrollReveal } from "./ScrollReveal";
import { GitCompare, ArrowRightLeft, Sparkles, Layers, Check, Info } from "lucide-react";

interface PatternComparisonProps {
  patterns: PatternProfile[];
}

export function PatternComparison({ patterns }: PatternComparisonProps) {
  const [patternAId, setPatternAId] = useState<number>(0);
  const [patternBId, setPatternBId] = useState<number>(1);

  if (!patterns || patterns.length === 0) {
    return null;
  }

  const patternA = patterns.find((p) => p.pattern_id === patternAId) || patterns[0];
  const patternB = patterns.find((p) => p.pattern_id === patternBId) || patterns[1] || patterns[0];

  const termsA = patternA?.top_terms || [];
  const termsB = patternB?.top_terms || [];

  // Compute exact set intersections and differences
  const setA = new Set(termsA.map((t) => t.toLowerCase()));
  const setB = new Set(termsB.map((t) => t.toLowerCase()));

  const commonTerms = termsA.filter((t) => setB.has(t.toLowerCase()));
  const distinctA = termsA.filter((t) => !setB.has(t.toLowerCase()));
  const distinctB = termsB.filter((t) => !setA.has(t.toLowerCase()));

  const swapPatterns = () => {
    setPatternAId(patternBId);
    setPatternBId(patternAId);
  };

  return (
    <section
      id="compare-patterns"
      aria-labelledby="compare-patterns-heading"
      className="space-y-6 scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              <GitCompare className="h-3.5 w-3.5" />
            </span>
            <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
              05 · Archetype Comparison Matrix
            </span>
          </div>
          <h2
            id="compare-patterns-heading"
            className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]"
          >
            Pairwise Pattern & Vocabulary Comparison
          </h2>
          <p className="mt-1 text-sm sm:text-base text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            Select two discovered clinical presentation archetypes to analyze common lexical overlaps, defining distinctive vocabulary, and corpus proportions.
          </p>
        </div>

        {/* Swap Button */}
        <button
          type="button"
          onClick={swapPatterns}
          aria-label="Swap compared patterns"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--surface)] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] hover:text-[var(--text-primary)] transition"
        >
          <ArrowRightLeft className="h-3.5 w-3.5" />
          <span>Swap Archetypes</span>
        </button>
      </div>

      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-6 sm:p-8 shadow-sm space-y-6">
        {/* Selector Controls */}
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Pattern A Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="pattern-a-select"
              className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider"
            >
              Primary Archetype (Pattern A)
            </label>
            <select
              id="pattern-a-select"
              value={patternAId}
              onChange={(e) => setPatternAId(Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-subtle)] px-3.5 py-2.5 text-sm sm:text-base font-medium text-[var(--text-primary)] focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 transition"
            >
              {patterns.map((p) => (
                <option key={p.pattern_id} value={p.pattern_id}>
                  Pattern {p.pattern_id + 1}: {p.display_name}
                </option>
              ))}
            </select>
          </div>

          {/* Pattern B Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="pattern-b-select"
              className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider"
            >
              Comparison Archetype (Pattern B)
            </label>
            <select
              id="pattern-b-select"
              value={patternBId}
              onChange={(e) => setPatternBId(Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--border-default)] bg-[var(--canvas-subtle)] px-3.5 py-2.5 text-sm sm:text-base font-medium text-[var(--text-primary)] focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 transition"
            >
              {patterns.map((p) => (
                <option key={p.pattern_id} value={p.pattern_id}>
                  Pattern {p.pattern_id + 1}: {p.display_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Side-by-Side Archetype Cards */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Pattern A Card */}
          <ScrollReveal delay={0} className="h-full">
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/20 p-5 dark:border-teal-900/40 dark:bg-teal-950/10 space-y-4 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <span className="font-mono text-xs sm:text-sm font-bold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
                    Pattern #{patternA.pattern_id + 1}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
                    {patternA.train_size ?? patternA.cluster_train_size ?? "N/A"} notes (
                    {patternA.train_fraction
                      ? `${(patternA.train_fraction * 100).toFixed(1)}%`
                      : patternA.cluster_train_fraction
                      ? `${(patternA.cluster_train_fraction * 100).toFixed(1)}%`
                      : "N/A"}
                    )
                  </span>
                </div>

                <h3 className="mt-3 text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
                  {patternA.display_name}
                </h3>

                {/* Distinct Terms for A */}
                <div className="mt-3 space-y-2">
                  <span className="block text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-teal-800 dark:text-teal-400">
                    Distinct Vocabulary to Pattern A
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {distinctA.length > 0 ? (
                      distinctA.map((term) => (
                        <span
                          key={term}
                          className="rounded bg-teal-100 dark:bg-teal-950/80 px-2.5 py-1 text-xs sm:text-sm font-mono font-medium text-teal-900 dark:text-teal-300 border border-teal-200 dark:border-teal-900"
                        >
                          {term}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-[var(--text-muted)] italic">
                        None (Full overlap with Pattern B)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* Pattern B Card */}
          <ScrollReveal delay={80} className="h-full">
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/20 p-5 dark:border-blue-900/40 dark:bg-blue-950/10 space-y-4 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <span className="font-mono text-xs sm:text-sm font-bold text-blue-800 dark:text-blue-400 uppercase tracking-wider">
                    Pattern #{patternB.pattern_id + 1}
                  </span>
                  <span className="font-mono text-xs sm:text-sm font-semibold text-[var(--text-secondary)]">
                    {patternB.train_size ?? patternB.cluster_train_size ?? "N/A"} notes (
                    {patternB.train_fraction
                      ? `${(patternB.train_fraction * 100).toFixed(1)}%`
                      : patternB.cluster_train_fraction
                      ? `${(patternB.cluster_train_fraction * 100).toFixed(1)}%`
                      : "N/A"}
                    )
                  </span>
                </div>

                <h3 className="mt-3 text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
                  {patternB.display_name}
                </h3>

                {/* Distinct Terms for B */}
                <div className="mt-3 space-y-2">
                  <span className="block text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-blue-800 dark:text-blue-400">
                    Distinct Vocabulary to Pattern B
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {distinctB.length > 0 ? (
                      distinctB.map((term) => (
                        <span
                          key={term}
                          className="rounded bg-blue-100 dark:bg-blue-950/80 px-2.5 py-1 text-xs sm:text-sm font-mono font-medium text-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-900"
                        >
                          {term}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-[var(--text-muted)] italic">
                        None (Full overlap with Pattern A)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* Common Lexical Intersection Strip */}
        <ScrollReveal delay={140}>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                Shared / Overlapping Vocabulary Tokens
              </h4>
            </div>
            {commonTerms.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {commonTerms.map((term) => (
                  <span
                    key={term}
                    className="rounded border border-amber-300/80 bg-amber-100/70 dark:border-amber-800/80 dark:bg-amber-950/50 px-3 py-1 text-xs sm:text-sm font-mono font-bold text-amber-950 dark:text-amber-200"
                  >
                    {term}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)] italic leading-relaxed">
                No overlapping top TF-IDF tokens between Pattern {patternA.pattern_id + 1} and Pattern {patternB.pattern_id + 1}. These archetypes occupy distinct manifolds in the 30-dimensional presentation space.
              </p>
            )}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
