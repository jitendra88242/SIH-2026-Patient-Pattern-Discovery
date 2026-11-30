"use client";

import React, { useState } from "react";
import {
  FileText,
  Binary,
  Cpu,
  Compass,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  ShieldAlert,
  Info,
} from "lucide-react";

export function HeroCaseSimulation() {
  const [activeStep, setActiveStep] = useState<number>(0);

  const steps = [
    {
      id: "input",
      title: "1. Clinical Input",
      badge: "Non-PHI History",
      icon: FileText,
      detail:
        "Chief Complaint: 'Substernal chest pressure and dyspnea on exertion' + HPI & ROS text.",
    },
    {
      id: "normalization",
      title: "2. TF-IDF Extraction",
      badge: "Vocabulary Space",
      icon: Binary,
      detail:
        "Normalized n-grams mapped across 1,678-document clinical dictionary (diagnoses strictly excluded).",
    },
    {
      id: "svd",
      title: "3. 30D SVD Latent Space",
      badge: "Geometric Geometry",
      icon: Cpu,
      detail:
        "Truncated SVD transforms high-dimensional word vectors into a continuous 30-dimensional coordinate vector.",
    },
    {
      id: "similarity",
      title: "4. Centroid Similarity",
      badge: "Cosine Calculation",
      icon: Compass,
      detail:
        "Dot product of normalized vectors computes geometric angles against all 10 discovered presentation centroids.",
    },
    {
      id: "matches",
      title: "5. Top Archetype Match",
      badge: "Pattern 5 Assigned",
      icon: CheckCircle2,
      detail:
        "Highest cosine similarity: 0.5123 (Pattern 5: Congestive, Ventricular, Aortic) strictly exceeding H6 cutoff (0.4333).",
    },
  ];

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-4 sm:p-6 space-y-4 min-w-0">
      {/* Simulation Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider break-words">
            Clinical Processing Pipeline · Illustrative Synthetic Case Simulation
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] sm:text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-md border border-amber-200 dark:border-amber-900/50 shrink-0 self-start sm:self-auto whitespace-nowrap">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          Illustrative Synthetic Example · Non-PHI
        </span>
      </div>

      {/* Step Pills & Progress Navigation */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-2.5">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          const isActive = activeStep === idx;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveStep(idx)}
              className={`text-left rounded-xl p-3 transition-all text-xs flex flex-col justify-between border ${
                isActive
                  ? "border-teal-500 bg-[var(--surface)] shadow-sm ring-1 ring-teal-500/30"
                  : "border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--border-default)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[var(--text-muted)] font-bold">
                  0{idx + 1}
                </span>
                <Icon
                  className={`h-4 w-4 ${
                    isActive
                      ? "text-teal-700 dark:text-teal-400"
                      : "text-[var(--text-muted)]"
                  }`}
                />
              </div>
              <div className="mt-2">
                <span className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                  {s.title}
                </span>
                <span className="block text-xs font-mono text-teal-800 dark:text-teal-400 truncate mt-0.5">
                  {s.badge}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Visual Showcase */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--surface)] p-5 sm:p-6 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-base sm:text-lg text-[var(--text-primary)]">
              {steps[activeStep].title}
            </span>
            <span className="font-mono text-xs sm:text-sm text-[var(--text-muted)]">
              — {steps[activeStep].badge}
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm text-[var(--text-muted)]">
            <span>Step {activeStep + 1} of 5</span>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          {steps[activeStep].detail}
        </p>

        {/* Live Step Artifact Preview */}
        {activeStep === 0 && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-4 font-mono text-xs sm:text-sm text-[var(--text-secondary)] space-y-1.5 leading-relaxed">
            <p><strong>Chief Complaint:</strong> Substernal chest pressure and dyspnea on exertion</p>
            <p><strong>HPI:</strong> 64-year-old with acute onset retrosternal chest tightness radiating to left jaw...</p>
            <p><strong>ROS:</strong> Positive for chest discomfort and dyspnea; negative for fever or cough.</p>
          </div>
        )}

        {activeStep === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {["substernal", "chest", "pressure", "dyspnea", "exertion", "radiating", "jaw", "diaphoresis"].map(
              (tok) => (
                <span
                  key={tok}
                  className="rounded-lg bg-teal-100 dark:bg-teal-950/70 px-3 py-1 font-mono text-xs sm:text-sm font-medium text-teal-900 dark:text-teal-300 border border-teal-200 dark:border-teal-900/50"
                >
                  +{tok}
                </span>
              )
            )}
          </div>
        )}

        {activeStep === 2 && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-4 font-mono text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
            <p className="text-[var(--text-primary)] font-semibold mb-1">
              TruncatedSVD Latent Coordinates (Sample 30D Vector):
            </p>
            <p className="truncate text-teal-800 dark:text-teal-300">
              [+0.2841, -0.1420, +0.3105, +0.0892, -0.4120, +0.1983, +0.0514, -0.1742, +0.2291, ...]
            </p>
          </div>
        )}

        {activeStep === 3 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs sm:text-sm">
            <div className="p-3 rounded-xl bg-[var(--canvas-subtle)] border border-[var(--border-subtle)]">
              <span className="text-[var(--text-muted)] block text-xs">Pattern 5 Centroid:</span>
              <span className="font-bold text-teal-800 dark:text-teal-400">cos = 0.5123 (Rank 1)</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--canvas-subtle)] border border-[var(--border-subtle)]">
              <span className="text-[var(--text-muted)] block text-xs">Pattern 4 Centroid:</span>
              <span className="font-semibold text-[var(--text-secondary)]">cos = 0.3812 (Rank 2)</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--canvas-subtle)] border border-[var(--border-subtle)]">
              <span className="text-[var(--text-muted)] block text-xs">Heuristic H6 Cutoff:</span>
              <span className="font-bold text-[var(--text-primary)]">0.4333</span>
            </div>
          </div>
        )}

        {activeStep === 4 && (
          <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 dark:border-teal-900/40 dark:bg-teal-950/20 p-4 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
              <span className="font-bold text-sm sm:text-base text-teal-950 dark:text-teal-100 break-words">
                Pattern 5: Congestive, Ventricular, Aortic, Standpoint
              </span>
              <span className="font-mono font-bold text-xs sm:text-sm text-teal-800 dark:text-teal-400 whitespace-nowrap">
                cos = 0.5123
              </span>
            </div>
            <p className="text-xs sm:text-sm text-teal-900/80 dark:text-teal-200/80 leading-relaxed">
              Exceeds calibrated cutoff (0.4333) by +0.0790 margin. Matched vocabulary: <strong>congestive</strong>.
            </p>
          </div>
        )}

        {/* Scientific Interpretation Footer */}
        <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--text-muted)] pt-2.5 border-t border-[var(--border-subtle)]">
          <Info className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
          <span>
            Cosine similarity measures geometric alignment in 30D latent space. It is <strong>not</strong> diagnostic confidence or clinical probability.
          </span>
        </div>
      </div>
    </div>
  );
}
