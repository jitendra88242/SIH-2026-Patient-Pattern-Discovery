"use client";

import React, { useRef, useEffect } from "react";
import { EvaluationResponse, PatternProfile } from "../types/api";
import { Printer, Download, X, ShieldCheck, AlertTriangle, FileText, CheckCircle2 } from "lucide-react";

interface ResearchBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  evaluation: EvaluationResponse | null;
  patterns: PatternProfile[];
}

const isNum = (v: unknown): v is number => typeof v === "number" && !isNaN(v);

export function ResearchBriefModal({
  isOpen,
  onClose,
  evaluation,
  patterns,
}: ResearchBriefModalProps) {
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add("brief-modal-open");
      return () => {
        document.body.classList.remove("brief-modal-open");
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const base = evaluation?.baseline_comparison.rule_baseline_k13;
  const model = evaluation?.baseline_comparison.best_clustering_model_k10;
  const specialty = evaluation?.evaluations.test_representative?.specialty_evaluation;
  const dx = evaluation?.evaluations.test_representative?.dx_group_evaluation;

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="brief-title"
      className="brief-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div className="brief-modal-card relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] shadow-2xl overflow-hidden">
        {/* Modal Actions Bar (hidden when printing) */}
        <div className="no-print flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--canvas-subtle)] px-6 py-3.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-teal-800 dark:text-teal-400">
              SIH26047 Research Brief · Printable Report
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800 transition dark:bg-teal-600 dark:hover:bg-teal-500 dark:text-slate-950"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)] transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div
          ref={printRef}
          className="print-container overflow-y-auto p-8 sm:p-12 space-y-8 bg-white text-slate-900 text-xs leading-relaxed"
        >
          {/* Document Cover Header */}
          <div className="report-section border-b-2 border-slate-900 pb-6 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <span className="font-mono text-[11px] font-bold text-teal-800 uppercase tracking-wider block">
                  Smart India Hackathon 2026 · Problem ID: SIH26047
                </span>
                <h1 id="brief-title" className="text-2xl font-black tracking-tight text-slate-900 mt-1">
                  SIH26047 Research Brief: Presentation Pattern Discovery
                </h1>
                <p className="text-sm font-semibold text-slate-700 mt-0.5">
                  Ministry of Ayush · Research brief (exploratory)
                </p>
              </div>
              <div className="text-right font-mono text-[11px] text-slate-500 shrink-0">
                <p>Date: {currentDate}</p>
                <p>Status: Exploratory research prototype</p>

              </div>
            </div>
          </div>

          {/* Section 1: Plain-English Executive Summary */}
          <div className="report-section space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-200 pb-1">
              1. Executive Summary (Non-Technical Overview)
            </h2>
            <p className="text-slate-700 leading-normal">
              This research prototype evaluates whether clinical presentation patterns can be discovered automatically
              from structured patient encounter histories without human diagnostic labels. Analyzing 1,678 patient records
              from the public MTSamples transcription corpus, the system extracts the patient&rsquo;s Chief Complaint,
              History of Present Illness (HPI), and Review of Systems (ROS). The unsupervised algorithm maps patient descriptions
              into a 30-dimensional SVD space and identifies <strong>10 distinct presentation archetypes</strong>.
              When given a new narrative, the model computes geometric cosine similarity against cluster centroids.
              Agreement with proxy labels is reported below with its uncertainty; it is not clinical validation.
            </p>
          </div>

          {/* Section 2: Research Objective & Scientific Pipeline */}
          <div className="report-section space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              2. Scientific Pipeline & Latent Geometry Architecture
            </h2>
            <p className="text-slate-700 leading-normal">
              <strong>Corpus:</strong> Publicly available clinical transcription records (MTSamples), strictly audited to exclude diagnosis,
              physical exam, and treatment plan sections prior to feature transformation.
            </p>
            <p className="text-slate-700 leading-normal">
              <strong>Latent Representation:</strong> TF-IDF extraction with sublinear scaling followed by TruncatedSVD dimensionality
              reduction to 30 components (retaining presentation geometry while smoothing synonymy).
            </p>
            <p className="text-slate-700 leading-normal">
              <strong>Clustering & Matching:</strong> K-Means (k=10) on L2-normalised SVD vectors, with cosine similarity to centroids. A heuristic cutoff
              (H6, the 5th percentile of training similarity) flags low-similarity inputs; it is not a calibrated probability.
            </p>
          </div>

          {/* Section 3: Empirical Benchmark Comparison */}
          <div className="report-section space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              3. Primary Benchmark Comparison: Rule Baseline vs. Discovered Presentation Model
            </h2>
            <table className="w-full text-left text-xs border border-slate-200 divide-y divide-slate-200">
              <thead className="bg-slate-50 font-mono text-[11px] text-slate-700">
                <tr>
                  <th className="p-2.5 font-bold">Scientific Evaluation Axis</th>
                  <th className="p-2.5 font-bold text-right">Rule Baseline (k=13)</th>
                  <th className="p-2.5 font-bold text-right">Clustering Model (k=10)</th>
                  <th className="p-2.5 font-bold text-right">Absolute difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                <tr>
                  <td className="p-2.5 font-sans font-semibold">Specialty Adjusted Rand Index (ARI)</td>
                  <td className="p-2.5 text-right">{base?.specialty_ari?.toFixed(4) ?? "Unavailable"}</td>
                  <td className="p-2.5 text-right font-bold text-teal-800">{model?.specialty_ari?.toFixed(4) ?? "Unavailable"}</td>
                  <td className="p-2.5 text-right font-bold text-teal-800">{(isNum(model?.specialty_ari) && isNum(base?.specialty_ari)) ? `${(model?.specialty_ari - base?.specialty_ari) >= 0 ? "+" : ""}${(model?.specialty_ari - base?.specialty_ari).toFixed(4)}` : "Unavailable"}</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-sans font-semibold">Specialty Majority Purity</td>
                  <td className="p-2.5 text-right">{base?.specialty_purity?.toFixed(4) ?? "Unavailable"}</td>
                  <td className="p-2.5 text-right font-bold">{model?.specialty_purity?.toFixed(4) ?? "Unavailable"}</td>
                  <td className="p-2.5 text-right">{(isNum(model?.specialty_purity) && isNum(base?.specialty_purity)) ? `${(model?.specialty_purity - base?.specialty_purity) >= 0 ? "+" : ""}${(model?.specialty_purity - base?.specialty_purity).toFixed(4)}` : "Unavailable"}</td>
                </tr>
                <tr>
                  <td className="p-2.5 font-sans font-semibold">Diagnosis-Group Proxy ARI</td>
                  <td className="p-2.5 text-right">{base?.dx_ari?.toFixed(4) ?? "Unavailable"}</td>
                  <td className="p-2.5 text-right font-bold">{model?.dx_ari?.toFixed(4) ?? "Unavailable"}</td>
                  <td className="p-2.5 text-right">{(isNum(model?.dx_ari) && isNum(base?.dx_ari)) ? `${(model?.dx_ari - base?.dx_ari) >= 0 ? "+" : ""}${(model?.dx_ari - base?.dx_ari).toFixed(4)}` : "Unavailable"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 4: Statistical Rigor */}
          <div className="report-section space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              4. Statistical Hypothesis Testing & Confidence Bounds
            </h2>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 p-3 rounded space-y-1 bg-slate-50/50">
                <span className="font-semibold block text-slate-900">Permutation null test ({specialty?.permutation_null?.n_permutations ?? "n unavailable"} shuffles)</span>
                <p className="text-slate-600">
                  Null distribution 95th percentile bound: <strong>{specialty?.permutation_null?.ari_p95?.toFixed(4) ?? "Unavailable"}</strong>.
                  Observed ARI (<strong>{specialty?.ari?.toFixed(4) ?? "Unavailable"}</strong>) is compared with that bound; this shows association with the proxy label, not clinical validity. Test sample n = {specialty?.n ?? "unavailable"}.
                </p>
              </div>
              <div className="border border-slate-200 p-3 rounded space-y-1 bg-slate-50/50">
                <span className="font-semibold block text-slate-900">Bootstrap interval ({specialty?.bootstrap_ci?.n_bootstraps ?? "n unavailable"} resamples)</span>
                <p className="text-slate-600">
                  Specialty ARI 95% Bootstrap CI:{" "}
                  <strong>
                    {specialty?.bootstrap_ci?.ari_ci95
                      ? `[${specialty.bootstrap_ci.ari_ci95[0].toFixed(4)}, ${specialty.bootstrap_ci.ari_ci95[1].toFixed(4)}]`
                      : "N/A"}
                  </strong>
                </p>
              </div>
            </div>
          </div>

          {/* Section 5: Catalog of 10 Discovered Presentation Patterns */}
          <div className="report-section space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              5. Catalog of 10 Discovered Presentation Archetypes
            </h2>
            <div className="space-y-1.5 font-mono text-[11px]">
              {patterns.map((p) => (
                <div key={p.pattern_id} className="flex justify-between border-b border-slate-100 py-1">
                  <span className="font-bold text-slate-900 w-24">Pattern #{p.pattern_id + 1}</span>
                  <span className="flex-1 font-sans font-medium text-slate-800 truncate pr-4">{p.display_name}</span>
                  <span className="text-slate-500 w-28 text-right">
                    {p.train_size ?? p.cluster_train_size ?? "N/A"} notes (
                    {p.train_fraction ? `${(p.train_fraction * 100).toFixed(1)}%` : "N/A"})
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 6: Dataset Exclusion Audit */}
          <div className="report-section space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              6. Dataset Provenance & Cohort Exclusion Audit
            </h2>
            <p className="text-slate-700 leading-normal">
              Of 4,999 raw MTSamples notes, 3,321 records were strictly excluded (3,281 missing Chief Complaint/HPI sections,
              40 empty/corrupted records), yielding an audited analytical cohort of 1,678 patient encounters. Group-aware splits
              prevent leakage across duplicate encounter templates.
            </p>
          </div>

          {/* Section 7: Dataset Scope & Limitations */}
          <div className="report-section space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1">
              7. Research Scope & Dataset Limitations
            </h2>
            <p className="text-slate-700 leading-normal">
              The dataset analyzed (MTSamples) consists of English-language allopathic transcription notes. It does <strong>not</strong>
              represent AYUSH-specific longitudinal patient histories (such as Prakriti, Vikriti, or Dosha evaluations).
              The Ministry of Ayush research context is preserved as an investigational pattern discovery demonstration; no claim
              of clinical validation or Ayurvedic disease classification is made.
            </p>
          </div>

          {/* Section 8: Regulatory & Non-Diagnostic Clinical Scope Notice */}
          <div className="report-section border-t-2 border-slate-900 pt-4 space-y-1.5 text-[10px] text-slate-600">
            <p className="font-bold text-slate-900 uppercase">
              Regulatory Notice & Non-Diagnostic Clinical Scope:
            </p>
            <p className="leading-relaxed">
              This document is an exploratory computer-science and medical-informatics research brief prepared for Smart India Hackathon 2026.
              The associated models, cosine similarity values, and presentation archetypes are investigational decision-support artifacts only.
              They do <strong>NOT</strong> constitute a medical diagnosis, clinical prognosis, or treatment recommendation.
              Cosine similarity quantifies geometric vector alignment in a learned feature space, not clinical probability.
            </p>
            <div className="flex justify-between items-center pt-2 font-mono text-[9px] text-slate-400">
              <span>SIH26047 · Ministry of Ayush Research Initiative</span>
              <span>Generated from backend evaluation artifacts</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
