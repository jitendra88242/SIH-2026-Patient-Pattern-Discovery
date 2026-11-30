"use client";

import React, { useState } from "react";
import { ScrollReveal } from "./ScrollReveal";
import {
  FileText,
  Filter,
  Binary,
  Layers,
  Network,
  Compass,
  Boxes,
  ChevronRight,
  Info,
  CheckCircle2,
  Cpu,
} from "lucide-react";

interface PipelineStage {
  step: string;
  name: string;
  category: string;
  shortDesc: string;
  fullDesc: string;
  parameters: Array<{ key: string; value: string }>;
  icon: React.ElementType;
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: "01",
    name: "Narrative Ingestion & Section Isolation",
    category: "Ingestion",
    shortDesc: "Extract Chief Complaint (CC), HPI, and ROS with strict diagnostic masking.",
    fullDesc:
      "Clinical notes from the 4,999 MTSamples corpus are parsed with regular-expression section splitters to extract presenting history (CC, HPI, ROS). Assessment, Impression, and Plan sections are programmatically masked to prevent label leakage.",
    parameters: [
      { key: "Corpus Size", value: "4,999 raw notes" },
      { key: "Target Sections", value: "CC + HPI + ROS" },
      { key: "Diagnosis Masking", value: "Assessment / Plan strictly excluded" },
    ],
    icon: FileText,
  },
  {
    step: "02",
    name: "Clinical Text Normalization",
    category: "Preprocessing",
    shortDesc: "Lowercasing, punctuation stripping, medical stopword filtering.",
    fullDesc:
      "Cleans raw transcriptions through whitespace normalization, lowercase folding, removal of non-clinical punctuation, and filtering against custom medical stopwords while preserving negation markers (e.g., 'denies', 'no', 'without').",
    parameters: [
      { key: "Negation Handling", value: "Preserved (denies, without, no)" },
      { key: "Section Weighting", value: "Equal weighting across CC/HPI/ROS" },
      { key: "Filtered Cohort", value: "1,678 validated histories" },
    ],
    icon: Filter,
  },
  {
    step: "03",
    name: "Sparse TF-IDF Vectorization",
    category: "Feature Extraction",
    shortDesc: "Sublinear term-frequency with unigram and bigram n-grams.",
    fullDesc:
      "Constructs a high-dimensional sparse feature space reflecting symptom terminology. Term frequencies are sublinearly scaled (1 + log(tf)) to reduce distortion from repetitive narrative phrasing.",
    parameters: [
      { key: "N-gram Range", value: "(1, 2) unigram + bigram" },
      { key: "Max Features", value: "5,000 terms" },
      { key: "Sublinear TF", value: "Enabled (true)" },
      { key: "Min Doc Frequency", value: "min_df = 3" },
    ],
    icon: Binary,
  },
  {
    step: "04",
    name: "Truncated SVD Dimensionality Reduction",
    category: "Latent Projection",
    shortDesc: "30 latent orthogonal components capture symptom semantic directions.",
    fullDesc:
      "Applies randomized Truncated Singular Value Decomposition (SVD) to project the 5,000-dimensional sparse vocabulary into a dense 30-dimensional semantic latent manifold, eliminating lexical noise and synonym sparsity.",
    parameters: [
      { key: "Latent Dimensions", value: "n_components = 30" },
      { key: "Solver", value: "Randomized SVD (scikit-learn)" },
      { key: "Random State", value: "42 (preregistered seed)" },
      { key: "Explained Variance", value: "Preserves primary symptom variance" },
    ],
    icon: Layers,
  },
  {
    step: "05",
    name: "KMeans Unsupervised Clustering",
    category: "Archetype Discovery",
    shortDesc: "Discovers 10 reproducible presentation archetypes via k-means++.",
    fullDesc:
      "Partitions the 30D latent vectors into k=10 clusters using k-means++ centroid initialization across 100 random restarts. Selected k=10 maximizes cluster specialty separation and clinical interpretability across ablations.",
    parameters: [
      { key: "Number of Clusters", value: "k = 10 archetypes" },
      { key: "Initialization", value: "k-means++" },
      { key: "Restarts", value: "n_init = 100" },
      { key: "Seed", value: "42 (frozen Gate 2 protocol)" },
    ],
    icon: Network,
  },
  {
    step: "06",
    name: "Case Intake & Cosine Matching",
    category: "Inference",
    shortDesc: "Direct vector projection and cosine similarity against 10 centroids.",
    fullDesc:
      "New clinical cases are normalized, transformed via the frozen TF-IDF and SVD pipelines, and compared geometrically to the 10 cluster centroids via cosine similarity. Scores are evaluated against the calibrated H6 cutoff (0.4333).",
    parameters: [
      { key: "Metric", value: "Cosine Similarity (0.0 to 1.0)" },
      { key: "H6 Cutoff", value: "Heuristic low-similarity cutoff (see API)" },
      { key: "Top-k Ranked", value: "Top-3 closest archetypes" },
      { key: "Vocabulary Alignment", value: "Matched vs corpus unentered tokens" },
    ],
    icon: Compass,
  },
  {
    step: "07",
    name: "3D PCA Projection & Spatial Manifold",
    category: "Visualization",
    shortDesc: "First 3 principal components computed from 30D space for 3D exploration.",
    fullDesc:
      "Projects the 30-dimensional latent representations into a 3-axis Cartesian manifold using Principal Component Analysis (PCA) for real-time spatial interaction, showing relative cluster densities and proximity boundaries.",
    parameters: [
      { key: "Input Coordinates", value: "30D dense SVD space" },
      { key: "Output Manifold", value: "PC1, PC2, PC3 coordinates" },
      { key: "Visual Encoding", value: "Color-coded by cluster assignment" },
      { key: "Interactive Canvas", value: "WebGL / HTML5 Canvas" },
    ],
    icon: Boxes,
  },
];

export function ModelArchitecture() {
  const [activeStep, setActiveStep] = useState<number>(0);
  const currentStage = PIPELINE_STAGES[activeStep];

  return (
    <section
      id="methodology"
      aria-labelledby="methodology-heading"
      className="space-y-6 scroll-mt-24"
    >
      <ScrollReveal delay={0}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                <Cpu className="h-3.5 w-3.5" />
              </span>
              <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
                01 · Research Methodology & Pipeline
              </span>
            </div>
            <h2
              id="methodology-heading"
              className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              Unsupervised Machine Learning Architecture
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[var(--text-secondary)] max-w-3xl leading-relaxed">
              7-stage mathematical pipeline: transforming raw clinical text into a 30-dimensional dense semantic manifold and 10 reproducible presentation archetypes.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] bg-[var(--canvas-subtle)] px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] shrink-0">
            <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
            <span>Champion: TF-IDF + SVD-30 + KMeans (k=10)</span>
          </div>
        </div>
      </ScrollReveal>

      {/* Interactive Horizontal Pipeline Steps Navigator */}
      <ScrollReveal delay={60}>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-6 shadow-sm space-y-6">
          <div className="overflow-x-auto pb-2 scrollbar-thin">
            <div className="flex items-center min-w-[700px] gap-2">
              {PIPELINE_STAGES.map((st, idx) => {
                const Icon = st.icon;
                const isActive = activeStep === idx;
                const isPassed = activeStep > idx;

                return (
                  <React.Fragment key={st.step}>
                    <button
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`flex-1 rounded-xl p-3 text-left transition-all border ${
                        isActive
                          ? "border-teal-600 bg-teal-50/70 dark:bg-teal-950/40 dark:border-teal-400 ring-1 ring-teal-600/30 shadow-sm"
                          : "border-[var(--border-subtle)] bg-[var(--canvas-subtle)] hover:bg-[var(--surface)] hover:border-teal-500/40"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-mono text-[10px] font-bold ${
                            isActive
                              ? "text-teal-800 dark:text-teal-300"
                              : "text-[var(--text-muted)]"
                          }`}
                        >
                          STEP {st.step}
                        </span>
                        <Icon
                          className={`h-4 w-4 ${
                            isActive
                              ? "text-teal-700 dark:text-teal-400"
                              : "text-[var(--text-muted)]"
                          }`}
                        />
                      </div>
                      <span
                        className={`mt-2 block text-xs font-bold truncate ${
                          isActive
                            ? "text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        {st.name}
                      </span>
                      <span className="block font-mono text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                        {st.category}
                      </span>
                    </button>

                    {idx < PIPELINE_STAGES.length - 1 && (
                      <ChevronRight className="h-4 w-4 text-[var(--text-faint)] shrink-0" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Active Stage Deep-Dive Card */}
          <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 dark:border-teal-900/50 dark:bg-teal-950/20 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-teal-200/60 dark:border-teal-900/60 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white font-mono font-bold text-sm shadow-sm dark:bg-teal-500 dark:text-slate-950">
                  {currentStage.step}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-teal-800 dark:text-teal-400 font-bold uppercase tracking-wider">
                      {currentStage.category}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                    {currentStage.name}
                  </h3>
                </div>
              </div>

              <span className="text-xs text-[var(--text-muted)] font-mono">
                Stage {activeStep + 1} of 7 in ML Lifecycle
              </span>
            </div>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {currentStage.fullDesc}
            </p>

            {/* Stage Parameters Matrix */}
            <div className="grid gap-3 sm:grid-cols-3 pt-2">
              {currentStage.parameters.map((param) => (
                <div
                  key={param.key}
                  className="rounded-lg border border-teal-200/70 bg-white/70 dark:border-teal-900/40 dark:bg-slate-900/60 p-3 space-y-1"
                >
                  <span className="block font-mono text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                    {param.key}
                  </span>
                  <span className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] font-mono">
                    {param.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
