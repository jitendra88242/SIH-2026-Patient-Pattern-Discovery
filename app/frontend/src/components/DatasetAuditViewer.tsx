"use client";

import React, { useState } from "react";
import { ScrollReveal } from "./ScrollReveal";
import { Database, FileText, CheckCircle2, Filter, Copy, Check } from "lucide-react";

interface DatasetAuditViewerProps {
  auditContent: string | null;
  loading: boolean;
}

export function DatasetAuditViewer({ auditContent, loading }: DatasetAuditViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!auditContent) return;
    navigator.clipboard.writeText(auditContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section id="audit" aria-labelledby="audit-heading" className="space-y-6 scroll-mt-24">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              <Database className="h-3.5 w-3.5" />
            </span>
            <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
              07 · Data Provenance & Audit
            </span>
          </div>
          <h2 id="audit-heading" className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Data Provenance & Exclusion Funnel
          </h2>
          <p className="mt-1 text-sm sm:text-base text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            Audited breakdown of the 4,999 raw MTSamples transcription corpus. Exclusions follow frozen Gate 2 preregistered criteria.
          </p>
        </div>
      </div>

      {/* Dataset Provenance & Scope Notice */}
      <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 dark:border-teal-900/40 dark:bg-teal-950/20 p-4 text-xs sm:text-sm text-[var(--text-secondary)] space-y-1.5 leading-relaxed">
        <div className="flex items-center gap-2 font-bold text-teal-950 dark:text-teal-200">
          <Database className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <span>Corpus Provenance & Clinical Data Boundaries</span>
        </div>
        <p>
          The underlying dataset originates from <strong>MTSamples</strong>, a publicly available benchmark corpus of de-identified English-language medical transcription notes from clinical encounters in the United States. This corpus was utilized to evaluate label-free narrative pattern discovery across diverse medical specialties.
        </p>
        <p className="text-teal-900/80 dark:text-teal-300/80 text-xs font-mono">
          Boundary Specification: This system is <strong>not an AYUSH longitudinal patient registry</strong> or hospital electronic health record (EHR) database. Findings represent unsupervised lexical-semantic clusters within transcription narratives, not validated diagnostic classes.
        </p>
      </div>

      {/* Visual Exclusion Funnel Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {/* Usable Records */}
        <ScrollReveal delay={0} className="h-full">
          <div className="rounded-xl border border-teal-200/90 bg-teal-50/60 p-5 dark:border-teal-900/60 dark:bg-teal-950/20 h-full flex flex-col justify-between">
            <div>
              <span className="block font-mono text-xs font-bold text-teal-800 dark:text-teal-300 uppercase tracking-wider">
                RETAINED USABLE HISTORIES
              </span>
              <span className="mt-2 block font-mono text-3xl sm:text-4xl font-black text-teal-900 dark:text-teal-200 tabular-nums">
                1,678
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              33.6% retention with verified Chief Complaint, HPI, and ROS sections.
            </p>
          </div>
        </ScrollReveal>

        {/* Excluded Records */}
        <ScrollReveal delay={80} className="h-full">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-sm h-full flex flex-col justify-between">
            <div>
              <span className="block font-mono text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                EXCLUDED RECORDS
              </span>
              <span className="mt-2 block font-mono text-3xl sm:text-4xl font-black text-[var(--text-primary)] tabular-nums">
                3,321
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              66.4% dropped due to missing history sections, non-history consults, or duplicates.
            </p>
          </div>
        </ScrollReveal>

        {/* Total Raw Corpus */}
        <ScrollReveal delay={160} className="h-full">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-sm h-full flex flex-col justify-between">
            <div>
              <span className="block font-mono text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                RAW MTSAMPLES CORPUS
              </span>
              <span className="mt-2 block font-mono text-3xl sm:text-4xl font-black text-[var(--text-primary)] tabular-nums">
                4,999
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Exact reconciliation verified: 1,678 + 3,321 = 4,999.
            </p>
          </div>
        </ScrollReveal>
      </div>

      {/* Audit Markdown Viewer */}
      <ScrollReveal delay={200}>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--canvas-subtle)] px-4 py-3">
            <div className="flex items-center gap-2 font-mono text-xs sm:text-sm text-[var(--text-secondary)]">
              <FileText className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              <span className="font-semibold">DATASET_AUDIT.md</span>
              <span className="text-[var(--text-faint)]">· Live Backend Provenance Artifact</span>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!auditContent}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] transition"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-teal-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)] animate-pulse">
              Loading provenance report...
            </div>
          ) : auditContent ? (
            <pre className="max-h-[26rem] overflow-auto p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap scrollbar-thin">
              {auditContent}
            </pre>
          ) : (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              Audit document is currently unavailable from the backend.
            </div>
          )}
        </div>
      </ScrollReveal>
    </section>
  );
}
