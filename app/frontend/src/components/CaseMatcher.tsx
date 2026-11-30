"use client";

import React, { FormEvent, useEffect, useState } from "react";
import { matchCase } from "../lib/api";
import { MatchResponse } from "../types/api";
import { AutocompleteField, SuggestionGroup } from "./AutocompleteField";
import {
  RotateCcw,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Loader2,
  CheckCircle2,
  HelpCircle,
  Info,
  Layers,
  Sparkles,
  Clock,
} from "lucide-react";

const CC_LEXICON = [
  "My chest hurts when I walk",
  "I feel out of breath when I climb stairs",
  "I have a bad stomach ache on the right side",
  "I have a cough and a sore throat",
  "My stomach hurts after I eat",
  "I have a bad headache and feel sick",
  "My heart is beating fast and I feel dizzy",
  "I have been throwing up since last night",
  "My lower back hurts and the pain goes down my leg",
  "My knees hurt and feel stiff",
  "I have a rash that itches",
  "I feel very tired all the time",
  "It burns when I pee",
  "My legs and ankles are swollen",
];

// Common natural-language duration & chronology expressions for HPI
const HPI_CHRONOLOGY_LEXICON = [
  "4 days",
  "For the past 4 days",
  "Symptoms started 4 days ago",
  "2 days ago",
  "For the past 2 days",
  "Symptoms began 2 days ago",
  "3 days ago",
  "For the past 3 days",
  "Symptoms began 3 days ago",
  "1 week ago",
  "For the past 1 week",
  "2 weeks",
  "For the past 2 weeks",
  "Symptoms started 2 weeks ago",
  "3 weeks",
  "For the past 3 weeks",
  "Symptoms began 3 weeks ago",
  "1 month",
  "For the past 1 month",
  "Started 1 month ago",
  "Since yesterday",
  "Since yesterday morning",
  "Since last night",
  "Started this morning",
  "Started several hours ago",
  "Over the past 24 hours",
  "Over the past 48 hours",
  "Symptoms began suddenly",
  "Symptoms developed gradually",
  "Symptoms are getting worse",
  "Symptoms are steadily worsening",
  "Symptoms are improving",
  "Symptoms come and go",
  "Symptoms are intermittent",
  "Symptoms are constant",
  "Pain is constant and unrelenting",
  "Episodes occur with physical exertion",
  "Symptoms are relieved by rest",
  "Worsens at night",
];

const HPI_LEXICON = [
  "It started suddenly and has been getting worse",
  "It comes and goes during the day",
  "It gets worse when I walk or climb stairs",
  "It gets better when I rest",
  "The pain moves from my chest to my left arm",
  "It started after I ate",
  "I have had it for about a week and it has not improved",
  "It was not like this before",
];

const HPI_GROUPS: SuggestionGroup[] = [
  {
    category: "Common Time & Chronology Expressions",
    badge: "Duration & Onset",
    icon: "clock",
    items: HPI_CHRONOLOGY_LEXICON,
  },
  {
    category: "Everyday descriptions",
    badge: "Illustrative",
    icon: "corpus",
    items: HPI_LEXICON,
  },
];

const ROS_LEXICON = [
  "I also have a cough but no fever",
  "I have a fever and chills",
  "I feel sick and have been throwing up",
  "I have no chest pain and no trouble breathing",
  "I feel dizzy when I stand up",
  "I have no headache and no vision changes",
  "My stomach is fine, no vomiting or diarrhea",
  "I have no swelling in my legs",
];

export const PRESETS = [
  {
    category: "Chest and breathing",
    label: "Chest pain when walking",
    cc: "My chest hurts when I walk",
    hpi: "It started about two weeks ago. It comes on when I climb stairs and gets better when I rest. Sometimes the pain moves from my chest to my left arm.",
    ros: "I feel a bit out of breath and dizzy, but I have no fever and no cough.",
  },
  {
    category: "Stomach",
    label: "Stomach ache on the right side",
    cc: "I have a bad stomach ache on the right side",
    hpi: "It began yesterday near my belly button and moved to the lower right side. It hurts more when I move.",
    ros: "I feel sick and I have been throwing up. I have a high temperature but no diarrhea.",
  },
  {
    category: "Cough and throat",
    label: "Cough and sore throat",
    cc: "I have been coughing for four days",
    hpi: "It started with a sore throat. The cough is getting worse and I bring up some yellow phlegm.",
    ros: "My throat hurts and I have a fever, but I have no chest pain.",
  },
];

export function CaseMatcher() {
  const [cc, setCc] = useState("");
  const [hpi, setHpi] = useState("");
  const [ros, setRos] = useState("");
  const [match, setMatch] = useState<MatchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const wordCount = [cc, hpi, ros]
    .filter(Boolean)
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  // The hero "Match a case" panel hands a synthetic preset to THIS matcher (no second matcher).
  useEffect(() => {
    const onPrefill = (e: Event) => {
      const d = (e as CustomEvent<{ cc: string; hpi: string; ros: string }>).detail;
      if (!d) return;
      setCc(d.cc); setHpi(d.hpi); setRos(d.ros); setMatch(null); setError(null);
    };
    window.addEventListener("prefill-case", onPrefill);
    return () => window.removeEventListener("prefill-case", onPrefill);
  }, []);

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setCc(preset.cc);
    setHpi(preset.hpi);
    setRos(preset.ros);
    setMatch(null);
    setError(null);
  };

  const clearInputs = () => {
    setCc("");
    setHpi("");
    setRos("");
    setMatch(null);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMatch(null);

    if (wordCount < 3) {
      setError("Please provide at least 3 clinical words across Chief Complaint, HPI, or Review of Systems.");
      return;
    }

    setLoading(true);
    try {
      const res = await matchCase({ chief_complaint: cc, hpi, ros });
      setMatch(res);
      setTimeout(() => {
        const el = document.getElementById("matching-results-anchor");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Matching service encountered an unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="match-case" aria-labelledby="case-intake-heading" className="space-y-6 scroll-mt-24">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
              03 · Case intake
            </span>
          </div>
          <h2 id="case-intake-heading" className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Case Intake & Presentation Matching
          </h2>
          <p className="mt-1 text-sm sm:text-base text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            Enter patient presentation text to project it into the 30-dimensional SVD latent space and evaluate cosine similarity against the 10 discovered presentation centroids.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs sm:text-sm text-[var(--text-muted)] shrink-0">
          <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          <span>Input text is not stored in the browser</span>
        </div>
      </div>

      <div className="card p-5 sm:p-7 space-y-6">
        {/* Preset Selector Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <span className="text-sm font-bold text-[var(--text-primary)]">
              Synthetic Demonstration Presets:
            </span>
            <span className="ml-1.5 text-xs sm:text-sm text-[var(--text-muted)]">
              (synthetic, non-PHI)
            </span>
          </div>
          <button
            type="button"
            onClick={clearInputs}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Form</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p)}
              className="group text-left rounded-xl border border-[var(--border-default)] bg-[var(--canvas-subtle)] p-4 sm:p-5 transition hover:border-teal-500 hover:bg-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <span className="block font-mono text-xs text-teal-800 dark:text-teal-400 font-bold uppercase tracking-wider">
                {p.category}
              </span>
              <span className="mt-1 block text-sm sm:text-base font-bold text-[var(--text-primary)] group-hover:text-teal-700 dark:group-hover:text-teal-300">
                {p.label}
              </span>
              <span className="mt-1 block truncate text-xs sm:text-sm text-[var(--text-muted)]">
                {p.cc}
              </span>
            </button>
          ))}
        </div>

        {/* Input Form with Autocomplete */}
        <p className="rounded-lg border border-[var(--border-default)] bg-[var(--canvas-subtle)] px-4 py-3 text-sm text-[var(--text-secondary)]">
          You can describe symptoms in your own words. Medical terminology is not required.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <AutocompleteField
            fieldId="cc-input"
            label="What is bothering you most?"
            simpleQuestion="Chief complaint"
            placeholder="e.g. My chest hurts when I walk"
            exampleText="Example: I feel out of breath when I climb stairs"
            value={cc}
            onChange={setCc}
            rows={2}
            suggestions={CC_LEXICON}
            helperText="Main problem"
          />

          <AutocompleteField
            fieldId="hpi-input"
            label="When did it start? How long has it been happening? Has it changed?"
            simpleQuestion="History of present illness (HPI)"
            placeholder="e.g. It started 4 days ago and is getting worse"
            exampleText="Example: It began 2 days ago when I was climbing stairs and has been getting worse"
            value={hpi}
            onChange={setHpi}
            rows={3}
            groups={HPI_GROUPS}
            helperText="Timing and change"
          />

          <AutocompleteField
            fieldId="ros-input"
            label="What other symptoms do you have? Are there any symptoms you do not have?"
            simpleQuestion="Review of systems (ROS)"
            placeholder="e.g. I have a cough but no fever"
            exampleText="Example: I feel a bit out of breath, but I have no cough and no fever"
            value={ros}
            onChange={setRos}
            rows={2}
            suggestions={ROS_LEXICON}
            helperText="Other symptoms, present or not"
          />

          {/* Form Actions & Telemetry Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-3 text-sm text-[var(--text-muted)]">
              <span className="font-mono tabular-nums font-bold text-base text-[var(--text-primary)]">
                {wordCount} words
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1.5 text-teal-800 dark:text-teal-400 font-medium">
                <ShieldCheck className="h-4 w-4" />
                <span>Text is not stored by this app</span>
              </span>
            </div>

            <button
              type="submit"
              disabled={loading || wordCount < 3}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:bg-teal-600 dark:hover:bg-teal-500 dark:text-slate-950"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Projecting into 30D Latent Space...</span>
                </>
              ) : (
                <>
                  <span>Match Presentation Pattern</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </div>

      {/* Matching Results Output Panel */}
      {match && (
        <div
          id="matching-results-anchor"
          className="card p-5 sm:p-7 space-y-6 animate-in fade-in slide-in-from-top-2 duration-300"
        >
          {/* Header Status Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-xs font-bold ${
                    match.is_confident_match
                      ? "bg-teal-100 text-teal-900 dark:bg-teal-950/80 dark:text-teal-200 border border-teal-200 dark:border-teal-800"
                      : "bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200 border border-amber-200 dark:border-amber-800"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {match.is_confident_match
                    ? "Above similarity cutoff"
                    : "Below similarity cutoff"}
                </span>
                <span className="text-xs sm:text-sm font-mono text-[var(--text-muted)]">
                  Heuristic Cutoff (H6): <strong>{match.h6_calibration_cutoff.toFixed(4)}</strong>
                </span>
                {!match.is_confident_match && (
                  <span className="rounded bg-amber-200/80 dark:bg-amber-900/60 px-2 py-0.5 text-xs font-mono font-bold text-amber-950 dark:text-amber-200">
                    Below Threshold
                  </span>
                )}
              </div>
              <h3 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                {match.top_patterns[0]?.display_name || "Archetype Match"}
              </h3>
              <p className="text-sm text-[var(--text-muted)] mt-1">
                {match.status_explanation}
              </p>

              {match.normalization && match.normalization.recognized_concepts.length > 0 && (
                <div className="mt-4 rounded-lg border border-[var(--border-default)] bg-[var(--canvas-subtle)] p-4 space-y-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Symptom concepts recognised in your wording
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {match.normalization.recognized_concepts.map((c, i) => (
                      <span
                        key={`${c.concept}-${i}`}
                        title={`From: "${c.matched_phrase}"`}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                          c.negated
                            ? "border-[var(--border-default)] text-[var(--text-muted)] line-through decoration-[var(--text-faint)]"
                            : "border-teal-300 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200"
                        }`}
                      >
                        {c.negated ? `no ${c.concept}` : c.concept}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Suggestions inferred from your words, not confirmed clinical facts. Your original text is unchanged;
                    symptoms you said you do not have are not counted as present.
                  </p>
                </div>
              )}

              {/* Explicit Out-of-Distribution Alert when below H6 */}
              {!match.is_confident_match && (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-amber-300 bg-amber-50/90 dark:border-amber-900/60 dark:bg-amber-950/40 p-4 text-xs sm:text-sm text-amber-950 dark:text-amber-200 space-y-1.5"
                >
                  <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                    <span>Low similarity to every pattern</span>
                  </div>
                  <p className="leading-relaxed">
                    The highest cosine similarity (<strong>{match.best_cosine_similarity.toFixed(4)}</strong>) is below the heuristic cutoff of <strong>{match.h6_calibration_cutoff.toFixed(4)}</strong>. The text may be unusual relative to the training notes, too short, or not in English. No pattern is a good geometric fit.
                  </p>
                  <div className="pt-1 text-xs text-amber-900/80 dark:text-amber-300/80 font-mono">
                    Adding more detail (timing, associated symptoms, pertinent negatives) changes the vector, but a low score does not mean anything clinically.
                  </div>
                </div>
              )}
            </div>

            <div className="sm:border-l sm:border-[var(--border-subtle)] sm:pl-6 text-left sm:text-right">
              <span className="block text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Highest cosine similarity
              </span>
              <span className="font-mono text-3xl sm:text-4xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums">
                {match.best_cosine_similarity.toFixed(4)}
              </span>
              <span className="block text-xs text-[var(--text-faint)] mt-0.5">
                Gap to runner-up: {match.similarity_margin.toFixed(4)}
              </span>
            </div>
          </div>

          {/* Top-3 Horizontal Similarity Comparison Bars */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                Cosine similarity to pattern centroids
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                Marker line = heuristic cutoff ({match.h6_calibration_cutoff.toFixed(4)})
              </span>
            </div>

            <div className="space-y-3.5">
              {match.top_patterns.map((p) => {
                const pct = Math.max(0, Math.min(100, p.cosine_similarity * 100));
                const isAboveH6 = p.cosine_similarity >= match.h6_calibration_cutoff;
                return (
                  <div key={p.pattern_id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-[var(--text-primary)] truncate max-w-md">
                        #{p.rank} · {p.display_name}
                      </span>
                      <span className="font-mono font-bold text-teal-800 dark:text-teal-300">
                        {p.cosine_similarity.toFixed(4)}
                      </span>
                    </div>

                    <div className="relative h-4 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isAboveH6
                            ? "bg-gradient-to-r from-teal-600 to-teal-500 dark:from-teal-500 dark:to-teal-400"
                            : "bg-gradient-to-r from-amber-600 to-amber-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                      {/* Cutoff Indicator Line */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-900 dark:bg-white z-10 opacity-70"
                        style={{ left: `${match.h6_calibration_cutoff * 100}%` }}
                        title={`Heuristic cutoff ${match.h6_calibration_cutoff.toFixed(4)}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed Ranked Patterns Grid */}
          <div className="space-y-3">
            <h4 className="text-xs sm:text-sm font-bold text-[var(--text-secondary)] uppercase tracking-wider">
              Pattern Profile & Explanatory Vocabulary
            </h4>
            <div className="grid gap-4 md:grid-cols-3">
              {match.top_patterns.map((p) => (
                <div
                  key={p.pattern_id}
                  className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-5 sm:p-6 flex flex-col justify-between space-y-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs sm:text-sm border-b border-[var(--border-subtle)] pb-2.5">
                      <span className="font-mono font-bold text-[var(--text-primary)] bg-[var(--canvas-subtle)] px-2 py-0.5 rounded">
                        Rank #{p.rank}
                      </span>
                      <span className="font-mono font-extrabold text-teal-800 dark:text-teal-300">
                        cos = {p.cosine_similarity.toFixed(4)}
                      </span>
                    </div>

                    <h5 className="mt-3.5 text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
                      {p.display_name}
                    </h5>

                    <p className="mt-1 text-sm font-mono text-[var(--text-muted)]">
                      {p.cluster_train_size} notes · {(p.cluster_train_fraction * 100).toFixed(1)}% of training corpus
                    </p>

                    {/* Matched Input Terms */}
                    <div className="mt-4 space-y-2">
                      <span className="block text-xs font-mono font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                        Input words found in pattern terms
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {p.matched_terms.length > 0 ? (
                          p.matched_terms.map((t) => (
                            <span
                              key={t}
                              className="rounded-lg bg-teal-100 dark:bg-teal-950/70 px-2.5 py-1 text-sm sm:text-[15px] font-mono font-medium text-teal-900 dark:text-teal-300"
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs sm:text-sm text-[var(--text-faint)] italic">
                            No direct overlap with the top defining terms. The similarity score reflects latent semantic alignment across the full feature vocabulary, not direct keyword overlap.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Corpus Frequent Unentered Terms */}
                  <div className="border-t border-[var(--border-subtle)] pt-3.5 space-y-2">
                    <span className="block text-xs font-mono font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      Other frequent terms in this pattern
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {p.corpus_frequent_unentered_terms.slice(0, 5).map((t) => (
                        <span
                          key={t}
                          className="rounded-lg border border-[var(--border-default)] bg-[var(--canvas-subtle)] px-2.5 py-1 text-xs sm:text-sm text-[var(--text-secondary)] font-mono"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scientific Disclaimer Note */}
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 text-xs sm:text-sm text-amber-950 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-200 space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <Info className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>Scientific Metric Interpretation Notice</span>
            </div>
            <p className="leading-relaxed">
              Cosine similarity measures geometric similarity in the learned 30-dimensional latent space. It is <strong>not</strong> clinical confidence, a diagnosis, a probability, or medical risk. Patterns are groups of similar dictated notes in a public English corpus. Example presets are synthetic.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
