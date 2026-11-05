"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Layers,
  ArrowRight,
  TrendingUp,
  Award,
  Database,
  Info,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { fetchOverview } from "../lib/api";
import { OverviewResponse } from "../types/api";

export default function DashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOverview()
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.warn("Could not reach backend API:", err.message);
        setError("Backend API is currently offline. Showing verified artifact values from reports/results/metrics.json.");
        setLoading(false);
      });
  }, []);

  // Pre-loaded verified benchmark metrics if backend is offline during static render
  const metrics = data?.headline_metrics || {
    baseline_specialty_ari: 0.0797,
    baseline_specialty_purity: 0.3571,
    model_specialty_ari: 0.1162,
    model_specialty_purity: 0.4107,
    relative_ari_gain: "+45.8%",
    model_dx_ari: 0.0941,
    model_dx_purity: 0.4848,
    h6_no_confident_match_cutoff: 0.4333,
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2 text-xs text-amber-800">
          <Info className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-emerald-900 via-slate-900 to-slate-950 text-white rounded-2xl p-6 sm:p-10 shadow-xl border border-emerald-900/40 relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            <Award className="w-3.5 h-3.5" />
            <span>SIH26047 &bull; Ministry of Ayush &bull; Pattern Discovery</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Presentation Pattern Discovery in Structured Patient Histories
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Unsupervised clinical pattern discovery grouping patient presentation histories (Chief Complaint + HPI + ROS) into recurring geometric archetypes, validated against held-out diagnosis groups and an 18-category rule-based baseline.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/new-case"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-md transition-all hover:scale-[1.02]"
            >
              <Activity className="w-4 h-4" />
              <span>Intake New Case</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/patterns"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-700 transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>Browse 10 Discovered Patterns</span>
            </Link>
            <Link
              href="/evaluation"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-700 transition-colors"
            >
              <TrendingUp className="w-4 h-4" />
              <span>View Scientific Benchmarks</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Specialty ARI Gain</span>
            <span className="p-1.5 rounded-md bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900">{metrics.relative_ari_gain}</div>
          <div className="text-xs text-emerald-600 font-medium">
            ARI 0.1162 vs baseline 0.0797
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Cluster Purity</span>
            <span className="p-1.5 rounded-md bg-blue-50 text-blue-600">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {(metrics.model_specialty_purity * 100).toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500">
            vs Baseline 35.7% (Majority floor: 19.6%)
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Discovered Patterns</span>
            <span className="p-1.5 rounded-md bg-purple-50 text-purple-600">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900">k = 10 Archetypes</div>
          <div className="text-xs text-purple-600 font-medium">
            SVD(30) + Cosine Distance
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>Audited Clinical Notes</span>
            <span className="p-1.5 rounded-md bg-amber-50 text-amber-600">
              <Database className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900">1,678 Notes</div>
          <div className="text-xs text-slate-500">
            Disjoint 80/20 train/test split
          </div>
        </div>
      </div>

      {/* Baseline Comparison Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Clustering Model vs Baseline Comparison
            </h2>
            <p className="text-xs text-slate-500">
              Evaluated on representative held-out test split (n=112 specialty notes, n=33 mapped diagnosis notes).
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">
            Development Mode Run
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-3">Approach</th>
                <th className="px-4 py-3">Clusters (k)</th>
                <th className="px-4 py-3">Specialty Purity</th>
                <th className="px-4 py-3">Specialty ARI</th>
                <th className="px-4 py-3">Specialty NMI</th>
                <th className="px-4 py-3">Dx Group Purity</th>
                <th className="px-4 py-3">Dx Group ARI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              <tr className="hover:bg-slate-50/50">
                <td className="px-6 py-3.5 font-medium flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  Rule-based CC Baseline (18 categories)
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">k=13</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.3571</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.0797</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.2871</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.4545</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.0333</td>
              </tr>
              <tr className="hover:bg-slate-50/50">
                <td className="px-6 py-3.5 font-medium flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  CC-only K-Means Ablation
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">k=13</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.3661</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.0876</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.3000</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.4242</td>
                <td className="px-4 py-3.5 font-mono text-xs">0.0636</td>
              </tr>
              <tr className="bg-emerald-50/60 font-semibold text-emerald-950">
                <td className="px-6 py-3.5 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Winning Model: TF-IDF + SVD(30) + K-Means</span>
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-emerald-700">k=10</td>
                <td className="px-4 py-3.5 font-mono text-xs text-emerald-700">0.4107</td>
                <td className="px-4 py-3.5 font-mono text-xs text-emerald-700">0.1162 (+45.8%)</td>
                <td className="px-4 py-3.5 font-mono text-xs text-emerald-700">0.4215</td>
                <td className="px-4 py-3.5 font-mono text-xs text-emerald-700">0.4848</td>
                <td className="px-4 py-3.5 font-mono text-xs text-emerald-700">0.0941</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Methodology & Scientific Safeguards Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Strict Scientific Safeguards Enforced</span>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
            <li>
              <strong>Label-Free Selection:</strong> Zero diagnosis or specialty labels entered vectorizer fitting, dimensionality reduction, hyperparameter search, or cluster selection.
            </li>
            <li>
              <strong>Permutation Null Validation:</strong> Observed ARI (0.1162) strictly exceeds the 95th percentile permutation null distribution (0.0240, p &lt; 0.01).
            </li>
            <li>
              <strong>Template Confound Ruled Out:</strong> Correlation between clusters and transcription section header format is near zero (ARI = 0.0007), proving semantic presentation clustering.
            </li>
            <li>
              <strong>Calibrated Match Threshold:</strong> Project heuristic H6 cutoff (0.4333) classifies low-similarity queries as &ldquo;no confident match&rdquo; rather than forcing an inaccurate match.
            </li>
          </ul>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <FileText className="w-4 h-4 text-blue-600" />
            <span>Transparent Scope &amp; Limitations</span>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4">
            <li>
              <strong>Decision Support Only:</strong> Not a diagnostic tool. Does not predict diseases, prescribe remedies, or replace clinical examination.
            </li>
            <li>
              <strong>Transcribed Notes Unit:</strong> MTSamples rows represent transcribed dictation encounters, not verified longitudinal patient histories.
            </li>
            <li>
              <strong>AYUSH Scope Boundary:</strong> No AYUSH-specific fields (Prakriti, Dashavidha Pariksha, Nadi) exist in MTSamples. AYUSH terminology must not be claimed as validated on this dataset.
            </li>
            <li>
              <strong>Privacy Guarantee:</strong> Zero patient text is logged, saved, or sent externally. All representations are ephemeral in-memory vectors.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

