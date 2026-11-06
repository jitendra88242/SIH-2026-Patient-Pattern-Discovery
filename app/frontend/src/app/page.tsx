"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { fetchOverview } from "../lib/api";
import { OverviewResponse } from "../types/api";

export default function DashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOverview()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "Overview API unavailable"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-slate-500">Loading verified project metrics from the API...</p>;
  if (error || !data) return (
    <div role="alert" className="max-w-3xl mx-auto rounded-xl border border-amber-200 bg-amber-50 p-6 space-y-2">
      <h1 className="text-lg font-bold text-amber-950">Project metrics unavailable</h1>
      <p className="text-sm text-amber-900">{error || "The API returned no overview."} No hardcoded or sample metrics are shown.</p>
    </div>
  );

  const m = data.headline_metrics;
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-semibold text-emerald-700">SIH26047 · Ministry of Ayush</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Presentation Pattern Discovery in Structured Patient Histories</h1>
        <p className="max-w-3xl text-sm text-slate-600">Exploratory analysis of presentation text. MTSamples contains English allopathic transcription samples, not AYUSH-specific longitudinal patient histories. This prototype is not diagnostic or clinically validated.</p>
        <p className="text-xs text-slate-500">Run mode: {data.run_mode} · Label status: {data.label_status} · Model: {data.winning_model}</p>
      </header>
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Metric label="Model specialty ARI" value={m.model_specialty_ari.toFixed(4)} />
        <Metric label="Model specialty purity" value={m.model_specialty_purity.toFixed(4)} />
        <Metric label="Baseline specialty ARI" value={m.baseline_specialty_ari.toFixed(4)} />
        <Metric label="Baseline specialty purity" value={m.baseline_specialty_purity.toFixed(4)} />
        <Metric label="Model diagnosis-group ARI" value={m.model_dx_ari.toFixed(4)} />
        <Metric label="Model diagnosis-group purity" value={m.model_dx_purity.toFixed(4)} />
      </section>
      <p className="text-xs text-slate-500">{data.disclaimer}</p>
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link className="text-emerald-700 underline" href="/new-case">New case</Link>
        <Link className="text-emerald-700 underline" href="/patterns">Patterns</Link>
        <Link className="text-emerald-700 underline" href="/evaluation">Evaluation</Link>
        <Link className="text-emerald-700 underline" href="/audit">Dataset audit</Link>
      </nav>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div>;
}
