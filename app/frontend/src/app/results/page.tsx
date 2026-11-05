"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Tag,
  HelpCircle,
  Stethoscope,
  Info,
  ShieldAlert,
} from "lucide-react";
import { MatchResponse } from "../../types/api";

export default function ResultsPage() {
  const [result, setResult] = useState<MatchResponse | null>(null);
  const [inputs, setInputs] = useState<{ cc: string; hpi: string; ros: string } | null>(null);

  useEffect(() => {
    const rawResult = sessionStorage.getItem("last_match_result");
    const rawInputs = sessionStorage.getItem("last_match_inputs");
    if (rawResult) {
      try {
        setResult(JSON.parse(rawResult));
      } catch (e) {
        console.error("Failed to parse stored match result", e);
      }
    }
    if (rawInputs) {
      try {
        setInputs(JSON.parse(rawInputs));
      } catch (e) {
        console.error("Failed to parse stored inputs", e);
      }
    }
  }, []);

  // Demo fallback if visited directly without intake
  const res: MatchResponse = result || {
    status: "confident_match",
    is_confident_match: true,
    best_cosine_similarity: 0.7428,
    h6_calibration_cutoff: 0.4333,
    similarity_margin: 0.2815,
    status_explanation: "Best cosine similarity 0.7428 exceeds H6 calibration cutoff 0.4333.",
    top_patterns: [
      {
        rank: 1,
        pattern_id: 5,
        display_name: "Pattern 6: coronary, angina, dyspnea, catheterization",
        cosine_similarity: 0.7428,
        metric_definition: "Cosine similarity in 30-dim SVD space to cluster centroid. Not a probability.",
        matched_terms: ["angina", "dyspnea", "chest", "pressure"],
        corpus_frequent_unentered_terms: ["catheterization", "stent", "infarction", "diaphoresis", "elevation"],
        corpus_frequency_note: "Frequent terms in training notes for this pattern, absent from current input. Useful for case-taking inquiry.",
        exemplar_note_ids: [2727, 2699, 2736],
        cluster_train_size: 178,
        cluster_train_fraction: 0.133,
      },
      {
        rank: 2,
        pattern_id: 9,
        display_name: "Pattern 10: cough, fever, sputum, wheezing",
        cosine_similarity: 0.4613,
        metric_definition: "Cosine similarity in 30-dim SVD space to cluster centroid. Not a probability.",
        matched_terms: ["dyspnea"],
        corpus_frequent_unentered_terms: ["cough", "fever", "sputum", "wheezing", "rales"],
        corpus_frequency_note: "Frequent terms in training notes for this pattern, absent from current input. Useful for case-taking inquiry.",
        exemplar_note_ids: [3612, 3650, 3688],
        cluster_train_size: 122,
        cluster_train_fraction: 0.0912,
      },
      {
        rank: 3,
        pattern_id: 4,
        display_name: "Pattern 5: spine, flexion, lumbar, paresthesias",
        cosine_similarity: 0.2819,
        metric_definition: "Cosine similarity in 30-dim SVD space to cluster centroid. Not a probability.",
        matched_terms: [],
        corpus_frequent_unentered_terms: ["spine", "lumbar", "flexion", "paresthesias"],
        corpus_frequency_note: "Frequent terms in training notes for this pattern, absent from current input. Useful for case-taking inquiry.",
        exemplar_note_ids: [3900, 4018, 204],
        cluster_train_size: 212,
        cluster_train_fraction: 0.1584,
      },
    ],
    disclaimer: "Exploratory decision-support prototype. Exploratory pattern match, not a diagnosis. Out-of-scope: disease prediction, diagnosis, triage.",
    model_metadata: {
      run_id: "tfidf_svd_30_kmeans_k_10",
      feature_set: "presentation_text (CC + HPI + ROS)",
      n_clusters: 10,
      representation: "TF-IDF + TruncatedSVD(30) + L2 Normalization",
    },
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Navigation header */}
      <div className="flex items-center justify-between">
        <Link
          href="/new-case"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Intake Another Case</span>
        </Link>
        <span className="text-xs text-slate-500 font-mono">
          Model: {res.model_metadata.run_id}
        </span>
      </div>

      {!result && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-600 shrink-0" />
          <span>Showing sample verification case. Intake a custom case from the New Case page anytime.</span>
        </div>
      )}

      {/* Match Status Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {res.is_confident_match ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Confident Match</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>No Confident Match</span>
                </span>
              )}
              <span className="text-xs text-slate-500">
                (Cutoff: {res.h6_calibration_cutoff.toFixed(4)})
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Matched: {res.top_patterns[0].display_name}
            </h1>
          </div>

          <div className="text-right sm:border-l sm:border-slate-100 sm:pl-6 space-y-0.5">
            <div className="text-xs text-slate-500 font-medium">Geometric Cosine Similarity</div>
            <div className="text-3xl font-extrabold text-emerald-700 font-mono">
              {res.best_cosine_similarity.toFixed(4)}
            </div>
            <div className="text-[11px] text-slate-400">
              Margin over rank 2: +{res.similarity_margin.toFixed(4)}
            </div>
          </div>
        </div>

        {/* Scientific Metric Clarification Note */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-slate-800 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-blue-600" />
            <span>Metric Definition &amp; Mathematical Interpretation</span>
          </div>
          <p>
            The score above is the <strong>geometric cosine similarity</strong> between the patient history and the cluster centroid in 30-dimensional SVD latent feature space. <em>It is strictly a vector angle metric and NOT a posterior probability, risk score, diagnostic confidence, or prevalence likelihood.</em>
          </p>
        </div>
      </div>

      {/* Inputs Summary if available */}
      {inputs && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm text-xs space-y-2">
          <div className="font-bold text-slate-700 uppercase tracking-wider">Submitted Clinical Inputs (Ephemereal)</div>
          {inputs.cc && (
            <div>
              <span className="font-semibold text-slate-600">Chief Complaint:</span>{" "}
              <span className="text-slate-800">{inputs.cc}</span>
            </div>
          )}
          {inputs.hpi && (
            <div>
              <span className="font-semibold text-slate-600">HPI:</span>{" "}
              <span className="text-slate-800">{inputs.hpi}</span>
            </div>
          )}
          {inputs.ros && (
            <div>
              <span className="font-semibold text-slate-600">ROS:</span>{" "}
              <span className="text-slate-800">{inputs.ros}</span>
            </div>
          )}
        </div>
      )}

      {/* Top 3 Ranked Presentation Patterns */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Top-3 Closest Discovered Presentation Patterns
        </h2>

        <div className="space-y-4">
          {res.top_patterns.map((p) => {
            const isRank1 = p.rank === 1;
            return (
              <div
                key={p.pattern_id}
                className={`bg-white rounded-xl border p-5 shadow-sm space-y-4 transition-all ${
                  isRank1 ? "border-emerald-500/80 ring-1 ring-emerald-500/20" : "border-slate-200"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center ${
                        isRank1 ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {p.rank}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">
                      {p.display_name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">
                      Cluster size: {p.cluster_train_size} notes ({(p.cluster_train_fraction * 100).toFixed(1)}%)
                    </span>
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {p.cosine_similarity.toFixed(4)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {/* Matched Terms */}
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-emerald-600" />
                      <span>Matched Presentation Terms</span>
                    </div>
                    {p.matched_terms.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {p.matched_terms.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-900 border border-emerald-200"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">No direct vocabulary overlap in top defining terms.</p>
                    )}
                  </div>

                  {/* Corpus Frequent Unentered Terms (Exploratory Case-Taking Inquiries) */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1">
                      <HelpCircle className="w-3 h-3 text-slate-500" />
                      <span>Cluster Frequent Unentered Terms (Inquiry Prompts)</span>
                    </div>
                    {p.corpus_frequent_unentered_terms.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {p.corpus_frequent_unentered_terms.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded text-xs font-medium bg-white text-slate-700 border border-slate-200"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">All top defining terms were entered.</p>
                    )}
                    <p className="text-[10px] text-slate-400 leading-tight">
                      These terms frequently co-occur in this pattern&apos;s training notes. In case-taking, consider inquiring whether the patient has these findings.
                    </p>
                  </div>
                </div>

                <div className="text-xs text-slate-500 pt-1 flex items-center justify-between">
                  <span>
                    Exemplar Note IDs in corpus:{" "}
                    <span className="font-mono text-slate-700 font-semibold">
                      {p.exemplar_note_ids.join(", ")}
                    </span>
                  </span>
                  <Link
                    href={`/patterns`}
                    className="text-emerald-700 hover:text-emerald-800 font-medium text-xs"
                  >
                    View Pattern Details &rarr;
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Disclaimer Card */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">Non-Diagnostic Exploratory Research Notice</p>
          <p>{res.disclaimer}</p>
        </div>
      </div>
    </div>
  );
}

