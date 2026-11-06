"use client";

import React, { useEffect, useState } from "react";
import { fetchEvaluation } from "../../lib/api";
import { EvaluationResponse } from "../../types/api";

function fmtNum(val: number | null | undefined, digits = 4): string {
  if (val === null || val === undefined || isNaN(val)) return "N/A";
  return val.toFixed(digits);
}

function fmtCI(ci: [number, number] | null | undefined, digits = 4): string {
  if (
    !ci ||
    !Array.isArray(ci) ||
    ci.length < 2 ||
    ci[0] === null ||
    ci[1] === null ||
    ci[0] === undefined ||
    ci[1] === undefined ||
    isNaN(ci[0]) ||
    isNaN(ci[1])
  ) {
    return "N/A";
  }
  return `[${ci[0].toFixed(digits)}, ${ci[1].toFixed(digits)}]`;
}

export default function EvaluationPage() {
  const [data, setData] = useState<EvaluationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchEvaluation()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Evaluation API unavailable"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-slate-500">Loading evaluation artifacts...</p>;
  if (error || !data) return <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">Evaluation data unavailable: {error || "No evaluation data returned"}. No static benchmark values are displayed.</div>;

  const base = data.baseline_comparison.rule_baseline_k13;
  const model = data.baseline_comparison.best_clustering_model_k10;
  const specialty = data.evaluations.test_representative.specialty_evaluation;
  const dx = data.evaluations.test_representative.dx_group_evaluation;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">Evaluation artifacts</h1>
        <p className="text-sm text-slate-600">Values below are loaded from the backend evaluation artifact. Run mode: {data.manifest.run_mode}. Treat development results as provisional.</p>
        <p className="text-xs text-slate-500">Preregistration hash recorded in manifest: {data.manifest.preregistration_hash}</p>
      </header>
      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50"><tr><th className="p-3">Metric</th><th className="p-3">Rule baseline</th><th className="p-3">Clustering model</th></tr></thead>
          <tbody>
            <tr><td className="p-3">Specialty ARI</td><td className="p-3">{fmtNum(base?.specialty_ari)}</td><td className="p-3">{fmtNum(model?.specialty_ari)}</td></tr>
            <tr><td className="p-3">Specialty purity</td><td className="p-3">{fmtNum(base?.specialty_purity)}</td><td className="p-3">{fmtNum(model?.specialty_purity)}</td></tr>
            <tr><td className="p-3">Diagnosis-group ARI</td><td className="p-3">{fmtNum(base?.dx_ari)}</td><td className="p-3">{fmtNum(model?.dx_ari)}</td></tr>
            <tr><td className="p-3">Diagnosis-group purity</td><td className="p-3">{fmtNum(base?.dx_purity)}</td><td className="p-3">{fmtNum(model?.dx_purity)}</td></tr>
          </tbody>
        </table>
      </section>
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <h2 className="font-semibold text-slate-900">Specialty evaluation</h2>
          <p className="text-sm">n = {specialty.n}; ARI = {fmtNum(specialty.ari)}; NMI = {fmtNum(specialty.nmi)}; purity = {fmtNum(specialty.purity)}.</p>
          <p className="text-xs text-slate-500">
            Permutation null p95: {fmtNum(specialty.permutation_null?.ari_p95)}. Reported bootstrap interval: {fmtCI(specialty.bootstrap_ci?.ari_ci95)}.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <h2 className="font-semibold text-slate-900">Diagnosis-group evaluation</h2>
          <p className="text-sm">n = {dx.n}; ARI = {fmtNum(dx.ari)}; NMI = {fmtNum(dx.nmi)}; purity = {fmtNum(dx.purity)}.</p>
          <p className="text-xs text-slate-500">
            Permutation null p95: {fmtNum(dx.permutation_null?.ari_p95)}. Reported bootstrap interval: {fmtCI(dx.bootstrap_ci?.ari_ci95)}.
          </p>
          <p className="text-xs text-slate-500">Diagnosis labels are provisional proxies and are not clinical validation.</p>
        </div>
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="font-semibold text-slate-900">Ablation Suite (Loaded from Evaluation Artifact)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="p-3">Ablation Level</th>
                <th className="p-3">Input Text Scope</th>
                <th className="p-3">Specialty ARI</th>
                <th className="p-3">Specialty Purity</th>
                <th className="p-3">DxGroup ARI</th>
                <th className="p-3">Silhouette</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 text-xs">
              {Object.entries(data.ablations).map(([key, abl]) => (
                <tr key={key} className={key.includes("Primary") ? "bg-emerald-50/50 font-medium text-emerald-950" : ""}>
                  <td className="p-3 font-mono">{key}</td>
                  <td className="p-3">{abl.description}</td>
                  <td className="p-3 font-mono">{fmtNum(abl.specialty_ari)}</td>
                  <td className="p-3 font-mono">{fmtNum(abl.specialty_purity)}</td>
                  <td className="p-3 font-mono">{fmtNum(abl.dx_ari)}</td>
                  <td className="p-3 font-mono">{fmtNum(abl.silhouette)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="text-xs text-slate-500">This page displays artifact values without claiming statistical validity. Confidence intervals, permutation inference, ablation definitions and confound analysis still require independent review.</p>
    </div>
  );
}
