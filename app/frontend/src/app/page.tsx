"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  fetchOverview,
  fetchPatterns,
  fetchEvaluation,
  fetchAuditSummary,
} from "../lib/api";
import type {
  OverviewResponse,
  PatternProfile,
  EvaluationResponse,
} from "../types/api";
import { MetricMatrix } from "../components/MetricMatrix";
import { SimpleOverview } from "../components/SimpleOverview";
import { GuidedTour } from "../components/GuidedTour";
import { LatentSpaceVisualizer } from "../components/LatentSpaceVisualizer";
import { CaseMatcher, PRESETS } from "../components/CaseMatcher";
import { PatternDirectory } from "../components/PatternDirectory";
import { PatternComparison } from "../components/PatternComparison";
import { BenchmarkSuite } from "../components/BenchmarkSuite";
import { DatasetAuditViewer } from "../components/DatasetAuditViewer";
import { ModelArchitecture } from "../components/ModelArchitecture";
import {
  Stethoscope,
  Layers,
  BarChart3,
  Database,
  Orbit,
  GitCompare,
  ArrowRight,
  Info,
  CheckCircle,
  Sparkles,
  HelpCircle,
  BookOpen,
  Cpu,
} from "lucide-react";

export default function DashboardPage() {
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [patterns, setPatterns] = useState<PatternProfile[]>([]);
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);
  const [audit, setAudit] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Mode: Simple Overview vs Researcher Mode
  const [viewMode, setViewMode] = useState<"simple" | "researcher">("simple");

  // First-time Guided Tour state
  const [isTourOpen, setIsTourOpen] = useState(false);

  useEffect(() => {
    Promise.allSettled([
      fetchOverview(),
      fetchPatterns(),
      fetchEvaluation(),
      fetchAuditSummary(),
    ])
      .then(([o, p, e, a]) => {
        const failures: string[] = [];
        if (o.status === "fulfilled") setOverview(o.value); else failures.push("overview");
        if (p.status === "fulfilled") setPatterns(p.value.patterns || []); else failures.push("patterns");
        if (e.status === "fulfilled") setEvaluation(e.value); else failures.push("evaluation");
        if (a.status === "fulfilled") setAudit(a.value.markdown_content); else failures.push("dataset audit");
        if (failures.length) {
          setLoadError(`Could not load: ${failures.join(", ")}. Other sections are unaffected. Check that the backend is running and artifacts are built.`);
        }
      })
      .finally(() => setLoading(false));

    // Check if user has seen guided tour
    try {
      const hasSeen = localStorage.getItem("sih26047_tour_completed");
      if (!hasSeen) {
        setIsTourOpen(true);
      }
    } catch (e) { }

    const handleOpenTour = () => setIsTourOpen(true);
    window.addEventListener("open-guided-tour", handleOpenTour);
    return () => window.removeEventListener("open-guided-tour", handleOpenTour);
  }, []);

  const openPreset = useCallback((p: { cc: string; hpi: string; ros: string }) => {
    window.dispatchEvent(new CustomEvent("prefill-case", { detail: { cc: p.cc, hpi: p.hpi, ros: p.ros } }));
    document.getElementById("match-case")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  return (
    <div className="space-y-16 sm:space-y-24 pb-16">
      {/* ========================================================================= */}
      {/* 1. EXECUTIVE RESEARCH BRIEF & HERO SECTION                               */}
      {/* ========================================================================= */}
      <section id="dashboard" aria-labelledby="hero-heading" className="scroll-mt-24 space-y-6">
        <div className="card hero-glow p-6 sm:p-10 lg:p-12 animate-hero-card">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14 items-center">
            {/* Left: message + primary actions */}
            <div className="lg:col-span-7 min-w-0 space-y-7">
              <div className="animate-hero-item stagger-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]">
                <span className="font-semibold text-teal-800 dark:text-teal-300">SIH26047</span>
                <span aria-hidden>/</span>
                <span>Ministry of Ayush</span>
                <span aria-hidden>/</span>
                <span>Research prototype</span>
              </div>

              <h1
                id="hero-heading"
                className="animate-hero-item stagger-2 max-w-[20ch] text-[clamp(2.1rem,2.4vw+1.3rem,3.25rem)] font-semibold tracking-[-0.03em] text-[var(--text-primary)] leading-[1.08] [text-wrap:balance]"
              >
                Discovering recurring presentation patterns in patient histories
              </h1>

              <p className="animate-hero-item stagger-3 text-[1.0625rem] sm:text-[1.1875rem] leading-[1.65] text-[var(--text-secondary)] max-w-xl [text-wrap:pretty]">
                {viewMode === "simple"
                  ? "Unsupervised text analysis groups similar patient narratives, without disease labels, and shows which group a new description most resembles."
                  : "TF-IDF, 30-component truncated SVD and K-Means (k=10) on public MTSamples notes. New text is compared to cluster centroids by cosine similarity. Scores are geometric, not probabilities."}
              </p>

              <div className="animate-hero-item stagger-4 flex flex-wrap items-center gap-x-3 gap-y-3">
                <button type="button" onClick={() => scrollToSection("match-case")} className="btn-primary !px-6 !py-3.5 !text-[15px]">
                  <Stethoscope className="h-4 w-4" />
                  <span>Match a case</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => scrollToSection("evaluation")} className="btn-secondary !py-3.5">
                  <BarChart3 className="h-4 w-4" />
                  <span>View evaluation</span>
                </button>
                <button type="button" onClick={() => setIsTourOpen(true)} className="inline-flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-semibold text-[var(--text-muted)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                  <HelpCircle className="h-4 w-4" />
                  <span>Guided tour</span>
                </button>
              </div>

              <div
                role="radiogroup"
                aria-label="Dashboard presentation mode"
                className="animate-hero-item stagger-5 inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--canvas-subtle)] p-0.5"
              >
                {(["simple", "researcher"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={viewMode === m}
                    onClick={() => setViewMode(m)}
                    className={`rounded-md px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                      viewMode === m
                        ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-sm"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {m === "simple" ? "Simple overview" : "Researcher mode"}
                  </button>
                ))}
              </div>
            </div>

            {/* Right: real entry point into the working Case Matcher */}
            <aside
              aria-label="Match a case"
              className="lg:col-span-5 animate-hero-item stagger-3 rounded-xl border border-[var(--border-default)] bg-[var(--surface-raised)] p-5 sm:p-6 space-y-5 shadow-[var(--card-shadow)]"
            >
              <div>
                <span className="eyebrow">Case matching</span>
                <p className="mt-1 text-lg font-semibold text-[var(--text-primary)]">Start from a synthetic case</p>
                <p className="mt-1 text-sm text-[var(--text-muted)] leading-relaxed">
                  Pick a case to load it into the case matcher below, or describe symptoms in your own words. Text goes only to this app&apos;s backend and is not stored.
                </p>
              </div>
              <ul className="space-y-2.5">
                {PRESETS.map((p, i) => (
                  <li key={p.label}>
                    <button
                      type="button"
                      onClick={() => openPreset(p)}
                      className="card-hover group w-full text-left rounded-lg border border-[var(--border-default)] bg-[var(--surface)] px-4 py-3.5 flex items-center gap-3.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--canvas-subtle)] font-mono text-xs font-semibold text-teal-800 dark:text-teal-300">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-[10.5px] uppercase tracking-[0.1em] text-[var(--text-muted)]">{p.category}</span>
                        <span className="block text-[15px] font-semibold text-[var(--text-primary)] truncate">{p.label}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-faint)] transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700 dark:group-hover:text-teal-300" />
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => scrollToSection("match-case")} className="btn-secondary w-full">
                <span>Open blank case intake</span>
              </button>
            </aside>
          </div>
        </div>

        {viewMode === "simple" ? (
          <SimpleOverview
            onExploreCases={() => scrollToSection("match-case")}
            onExplorePatterns={() => scrollToSection("patterns")}
          />
        ) : (
          <div className="grid gap-px overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--border-default)] sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Selected configuration", overview?.winning_model ?? "Unavailable"],
              ["Patterns (k)", overview?.n_patterns != null ? String(overview.n_patterns) : "Unavailable"],
              ["Low-similarity cutoff (H6, heuristic)", overview?.headline_metrics?.h6_no_confident_match_cutoff != null ? overview.headline_metrics.h6_no_confident_match_cutoff.toFixed(4) : "Unavailable"],
              ["Label status", overview?.label_status ?? "Unavailable"],
            ].map(([k, v]) => (
              <div key={k} className="bg-[var(--surface)] p-4 min-w-0">
                <span className="block text-[11px] font-medium text-[var(--text-muted)]">{k}</span>
                <span className="mt-1 block font-mono text-sm font-semibold text-[var(--text-primary)] break-words">{v}</span>
              </div>
            ))}
          </div>
        )}

        {loadError && (
          <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            {loadError}
          </div>
        )}

        {/* 1.2 Researcher Performance Matrix (Shown in Researcher Mode) */}
        {viewMode === "researcher" && (
          <MetricMatrix
            overview={overview}
            evaluation={evaluation}
            loading={loading}
            error={loadError}
          />
        )}
      </section>

      {/* ========================================================================= */}
      {/* 2. RESEARCH METHODOLOGY & MACHINE LEARNING PIPELINE                      */}
      {/* ========================================================================= */}
      <ModelArchitecture />

      {/* ========================================================================= */}
      {/* 3. INTERACTIVE 3D LATENT SPACE VISUALIZER                                */}
      {/* ========================================================================= */}
      <LatentSpaceVisualizer />

      {/* ========================================================================= */}
      {/* 4. CLINICAL CASE INTAKE & SIMILARITY MATCHER                             */}
      {/* ========================================================================= */}
      <CaseMatcher />

      {/* ========================================================================= */}
      {/* 5. DISCOVERED PRESENTATION PATTERNS CATALOG                              */}
      {/* ========================================================================= */}
      <PatternDirectory patterns={patterns} loading={loading} />

      {/* ========================================================================= */}
      {/* 6. INTERACTIVE ARCHETYPE COMPARISON MATRIX                               */}
      {/* ========================================================================= */}
      <PatternComparison patterns={patterns} />

      {/* ========================================================================= */}
      {/* 7. SCIENTIFIC EVALUATION & BENCHMARK SUITE (WITH PDF EXPORT)             */}
      {/* ========================================================================= */}
      <BenchmarkSuite
        evaluation={evaluation}
        patterns={patterns}
        loading={loading}
      />

      {/* ========================================================================= */}
      {/* 8. DATASET EXCLUSION AUDIT & PROVENANCE REPORT                           */}
      {/* ========================================================================= */}
      <DatasetAuditViewer auditContent={audit} loading={loading} />

      {/* First-Time Guided Tour Modal */}
      <GuidedTour
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        onNavigateToSection={scrollToSection}
      />
    </div>
  );
}
