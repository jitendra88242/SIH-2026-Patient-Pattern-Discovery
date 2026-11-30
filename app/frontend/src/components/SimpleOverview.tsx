"use client";

import React from "react";
import {
  FileText,
  Brain,
  Search,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Info,
  HelpCircle,
  Stethoscope,
  Layers,
} from "lucide-react";

interface SimpleOverviewProps {
  onExploreCases: () => void;
  onExplorePatterns: () => void;
}

export function SimpleOverview({
  onExploreCases,
  onExplorePatterns,
}: SimpleOverviewProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 3 Clear Plain-Language Steps */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Step 1: What does the project do? */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-teal-500/50 transition-colors min-w-0">
          <div className="space-y-3 min-w-0">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 font-bold text-base">
                1
              </span>
              <span className="font-mono text-xs text-teal-800 dark:text-teal-400 font-bold uppercase tracking-wider bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 rounded-md">
                The Data
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] break-words">
              What does the project do?
            </h3>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed break-words">
              It analyzes real-world medical transcription notes (the open-source MTSamples dataset).
              The system carefully isolates how a patient describes their illness—their <strong>Chief Complaint</strong>,
              <strong>History of Present Illness</strong>, and <strong>Review of Systems</strong>—while strictly removing final diagnoses to prevent artificial bias.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-3.5 text-xs sm:text-sm text-[var(--text-muted)] font-mono break-words">
            <strong>Audited Cohort:</strong> 1,678 patient encounter histories analyzed
          </div>
        </div>

        {/* Step 2: What does the AI do? */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-teal-500/50 transition-colors min-w-0">
          <div className="space-y-3 min-w-0">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 font-bold text-base">
                2
              </span>
              <span className="font-mono text-xs text-blue-800 dark:text-blue-400 font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-md">
                The Algorithm
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] break-words">
              What does the AI do?
            </h3>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed break-words">
              Without any doctor telling the computer what diseases exist, the algorithm discovers natural similarities in symptoms.
              It mathematically organizes all 1,678 patient stories into <strong>10 distinct presentation archetypes</strong>
              (such as chest pain presentations, gastrointestinal discomfort, or neurological symptoms).
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-3.5 text-xs sm:text-sm text-[var(--text-muted)] font-mono break-words">
            <strong>Discovered Patterns:</strong> 10 natural symptom groups discovered
          </div>
        </div>

        {/* Step 3: What can users explore? */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-teal-500/50 transition-colors min-w-0">
          <div className="space-y-3 min-w-0">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-bold text-base">
                3
              </span>
              <span className="font-mono text-xs text-amber-800 dark:text-amber-400 font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-md">
                Your Exploration
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] break-words">
              What can you explore?
            </h3>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed break-words">
              You can type in a new patient story or click a pre-made sample case. The computer maps the new story into its mathematical map
              and instantly shows which of the 10 archetypes it most closely resembles, highlighting shared words and helpful symptom questions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onExploreCases}
              className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-teal-800 transition dark:bg-teal-600 dark:hover:bg-teal-500 dark:text-slate-950 shadow-sm whitespace-nowrap"
            >
              <Stethoscope className="h-4 w-4 shrink-0" />
              <span>Try Sample Case</span>
            </button>
            <button
              type="button"
              onClick={onExplorePatterns}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--surface)] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] transition whitespace-nowrap"
            >
              <Layers className="h-4 w-4 shrink-0" />
              <span>10 Archetypes</span>
            </button>
          </div>
        </div>
      </div>

      {/* Visual Workflow Infographic */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-6 sm:p-8 shadow-sm space-y-4">
        <h4 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          How Presentation Pattern Discovery Works (Step-by-Step Flow)
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-4 space-y-2">
            <span className="font-mono text-xs text-teal-800 dark:text-teal-400 font-bold block">
              PHASE 1
            </span>
            <p className="font-bold text-sm sm:text-base text-[var(--text-primary)]">Doctor / Patient Story</p>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              Captures presenting complaints, timeline of onset, and body system observations.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-4 space-y-2">
            <span className="font-mono text-xs text-teal-800 dark:text-teal-400 font-bold block">
              PHASE 2
            </span>
            <p className="font-bold text-sm sm:text-base text-[var(--text-primary)]">Mathematical Coordinates</p>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              Words are converted into 30 geometric dimensions representing clinical themes.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-4 space-y-2">
            <span className="font-mono text-xs text-teal-800 dark:text-teal-400 font-bold block">
              PHASE 3
            </span>
            <p className="font-bold text-sm sm:text-base text-[var(--text-primary)]">Angle Comparison</p>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              Measures cosine similarity (geometric angle) to the 10 archetype centerpoints.
            </p>
          </div>

          <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 dark:border-teal-900/40 dark:bg-teal-950/20 p-4 space-y-2">
            <span className="font-mono text-xs text-teal-800 dark:text-teal-400 font-bold block">
              PHASE 4
            </span>
            <p className="font-bold text-sm sm:text-base text-teal-950 dark:text-teal-100">Decision Support</p>
            <p className="text-xs sm:text-sm text-teal-900/80 dark:text-teal-200/80 leading-relaxed">
              Surfaces related symptom questions and patterns to help clinicians explore patient presentations.
            </p>
          </div>
        </div>

        {/* Plain-Language Clinical Disclaimer */}
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 sm:p-5 text-xs sm:text-sm text-amber-950 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-200 flex items-start gap-3 leading-relaxed">
          <Info className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <p>
            <strong>Research Prototype Notice:</strong> This system discovers recurring patterns in public transcription records.
            It does <strong>not</strong> provide a medical diagnosis or treatment plan. A high similarity score simply means the patient&rsquo;s description uses similar words to a group of historical records.
          </p>
        </div>
      </div>
    </div>
  );
}
