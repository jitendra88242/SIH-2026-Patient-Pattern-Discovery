"use client";

import React, { FormEvent, useEffect, useMemo, useState } from "react";
import {
  fetchOverview, fetchPatterns, fetchEvaluation, fetchAuditSummary, matchCase,
} from "../lib/api";
import type { OverviewResponse, PatternProfile, EvaluationResponse, MatchResponse } from "../types/api";
import {
  Activity, ArrowRight, BarChart3, Database, Layers, Loader2, Search,
  ShieldCheck, Sparkles, Stethoscope, AlertCircle, RotateCcw,
} from "lucide-react";

const presets = [
  { label: "Cardiovascular / Angina", cc: "Substernal chest pressure and dyspnea on exertion", hpi: "The patient is a 64-year-old with acute onset retrosternal chest tightness radiating to the left jaw and shoulder, accompanied by diaphoresis and mild nausea beginning 2 hours prior to arrival.", ros: "Positive for chest discomfort and dyspnea; negative for fever, chills, cough, or hemoptysis." },
  { label: "Gastrointestinal / Abdominal", cc: "Severe right lower quadrant abdominal pain with nausea", hpi: "Symptoms began 18 hours ago with periumbilical discomfort that localized to the right lower quadrant, worsening with movement and accompanied by low-grade fever and vomiting.", ros: "Positive for nausea and anorexia; negative for hematuria or dysuria." },
  { label: "Respiratory / Bronchial", cc: "Productive cough, fever, and wheezing for 4 days", hpi: "The patient presents with progressive shortness of breath, copious yellow sputum production, and pleuritic chest tightness following an upper respiratory viral illness.", ros: "Positive for cough, wheezing, and fever; negative for calf pain, swelling, or orthopnea." },
];

function MetricCard({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"><p className="text-xs font-semibold uppercase tracking-[.12em] text-slate-500">{label}</p><p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">{value}</p>{note && <p className="mt-2 text-xs text-slate-500">{note}</p>}</div>;
}

function SectionHeading({ eyebrow, title, description, icon: Icon }: { eyebrow: string; title: string; description: string; icon: React.ElementType }) {
  return <div className="mb-6 flex items-start gap-4"><div className="rounded-2xl bg-slate-950 p-3 text-emerald-300 shadow-lg shadow-slate-900/10"><Icon className="h-5 w-5" /></div><div><p className="text-[11px] font-bold uppercase tracking-[.18em] text-emerald-700">{eyebrow}</p><h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{title}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{description}</p></div></div>;
}

export default function DashboardPage() {
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [patterns, setPatterns] = useState<PatternProfile[]>([]);
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);
  const [audit, setAudit] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cc, setCc] = useState("");
  const [hpi, setHpi] = useState("");
  const [ros, setRos] = useState("");
  const [match, setMatch] = useState<MatchResponse | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matching, setMatching] = useState(false);
  const [patternQuery, setPatternQuery] = useState("");

  useEffect(() => {
    Promise.all([fetchOverview(), fetchPatterns(), fetchEvaluation(), fetchAuditSummary()])
      .then(([o, p, e, a]) => {
        setOverview(o); setPatterns(p.patterns || []); setEvaluation(e); setAudit(a.markdown_content);
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : "One or more project APIs are unavailable."))
      .finally(() => setLoading(false));
  }, []);

  const wordCount = [cc, hpi, ros].filter(Boolean).join(" ").trim().split(/\s+/).filter(Boolean).length;
  const filteredPatterns = useMemo(() => patterns.filter((p) => {
    const q = patternQuery.toLowerCase();
    return p.display_name.toLowerCase().includes(q) || p.top_terms.some((term) => term.toLowerCase().includes(q));
  }), [patterns, patternQuery]);

  const applyPreset = (preset: typeof presets[number]) => {
    setCc(preset.cc); setHpi(preset.hpi); setRos(preset.ros); setMatch(null); setMatchError(null);
  };
  const clearCase = () => { setCc(""); setHpi(""); setRos(""); setMatch(null); setMatchError(null); };

  async function submitCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMatchError(null); setMatch(null);
    if (wordCount < 3) { setMatchError("Enter at least 3 words across the case fields."); return; }
    setMatching(true);
    try {
      const response = await matchCase({ chief_complaint: cc, hpi, ros });
      setMatch(response);
      window.setTimeout(() => document.getElementById("match-output")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : "Matching service unavailable.");
    } finally { setMatching(false); }
  }

  const specialty = evaluation?.evaluations.test_representative.specialty_evaluation;
  const baseline = evaluation?.baseline_comparison.rule_baseline_k13;
  const model = evaluation?.baseline_comparison.best_clustering_model_k10;

  return <div className="space-y-20 pb-12">
    <section id="dashboard" className="scroll-mt-28">
      <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-9 text-white shadow-2xl shadow-slate-900/15 sm:px-10 sm:py-12">
        <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-semibold text-emerald-200"><span className="h-2 w-2 rounded-full bg-emerald-400" /> SIH26047 · MINISTRY OF AYUSH · RESEARCH PROTOTYPE</div>
          <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">Presentation Pattern <span className="text-emerald-300">Discovery</span></h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">Explore recurring structures in clinical presentation text through unsupervised pattern discovery, transparent evaluation, and geometric similarity matching.</p>
          <div className="mt-7 flex flex-wrap gap-3"><a href="#match-case" className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300">Match a case <ArrowRight className="h-4 w-4" /></a><a href="#patterns" className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">Explore patterns</a></div>
          <p className="mt-6 max-w-3xl text-xs leading-5 text-slate-400">Research prototype only. MTSamples contains English allopathic transcription samples, not AYUSH-specific longitudinal histories. This system is not diagnostic or clinically validated.</p>
        </div>
      </div>
      <div className="mt-7 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-emerald-700">Research snapshot</p><h2 className="mt-1 text-xl font-bold text-slate-950">Model performance overview</h2></div><span className="text-xs text-slate-500">{overview ? `Model · ${overview.winning_model}` : "Loading backend artifacts…"}</span></div>
      {loading && <div className="mt-5 flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading live project artifacts…</div>}
      {loadError && <div role="alert" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Some project data could not be loaded: {loadError}. Metrics are not replaced with sample values.</div>}
      {overview && <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard label="Model specialty ARI" value={overview.headline_metrics.model_specialty_ari.toFixed(4)} note="Adjusted Rand Index" />
        <MetricCard label="Model specialty purity" value={overview.headline_metrics.model_specialty_purity.toFixed(4)} note="Cluster majority-label purity" />
        <MetricCard label="Baseline specialty ARI" value={overview.headline_metrics.baseline_specialty_ari.toFixed(4)} note="Rule-based baseline" />
        <MetricCard label="Baseline specialty purity" value={overview.headline_metrics.baseline_specialty_purity.toFixed(4)} />
        <MetricCard label="Diagnosis-group ARI" value={overview.headline_metrics.model_dx_ari.toFixed(4)} note="Provisional proxy labels" />
        <MetricCard label="Diagnosis-group purity" value={overview.headline_metrics.model_dx_purity.toFixed(4)} note="Not clinical validation" />
      </div>}
      {overview && <p className="mt-4 text-xs leading-5 text-slate-500">Run mode: {overview.run_mode} · Label status: {overview.label_status} · {overview.disclaimer}</p>}
    </section>

    <section id="match-case" className="scroll-mt-28">
      <SectionHeading eyebrow="Out-of-sample analysis" title="Match a patient presentation" description="Enter presentation text to compare it geometrically against the discovered cluster centroids. Inputs are sent to the matching API and are not stored by this interface." icon={Stethoscope} />
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600"><Sparkles className="h-4 w-4 text-emerald-600" /> Synthetic demo presets · illustrative only</div><button type="button" onClick={clearCase} className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200"><RotateCcw className="h-3.5 w-3.5" /> Clear form</button></div>
        <div className="mb-6 flex flex-wrap gap-2">{presets.map((p) => <button key={p.label} type="button" onClick={() => applyPreset(p)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50">{p.label}</button>)}</div>
        <form onSubmit={submitCase} className="space-y-5">
          <Field label="Chief complaint (CC)" value={cc} onChange={setCc} placeholder="Primary presenting symptom or reason for encounter…" />
          <Field label="History of present illness (HPI)" value={hpi} onChange={setHpi} placeholder="Chronology, onset, quality, severity, aggravating and relieving factors…" multiline />
          <Field label="Review of systems (ROS)" value={ros} onChange={setRos} placeholder="Pertinent positive and negative findings by system…" multiline />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5"><div className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4 text-emerald-600" /> {wordCount} words · No patient text persisted in browser storage</div><button type="submit" disabled={matching || wordCount < 3} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300">{matching ? <><Loader2 className="h-4 w-4 animate-spin" /> Matching…</> : <>Match presentation <ArrowRight className="h-4 w-4" /></>}</button></div>
          {matchError && <p role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"><AlertCircle className="h-4 w-4" /> {matchError}</p>}
        </form>
      </div>
      {match && <div id="match-output" className="scroll-mt-28 space-y-5 rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Live API response · ranked geometric matches</p><h3 className="mt-1 text-xl font-bold text-slate-950">{match.top_patterns[0]?.display_name || "No ranked pattern returned"}</h3><p className="mt-1 text-xs text-slate-600">{match.is_confident_match ? "Above the prototype's heuristic similarity cutoff" : "Below the prototype's heuristic similarity cutoff"}</p></div><div className="rounded-2xl bg-slate-950 px-5 py-3 text-right text-white"><p className="text-[10px] uppercase tracking-wider text-slate-400">Cosine similarity</p><p className="font-mono text-3xl font-bold text-emerald-300">{match.best_cosine_similarity.toFixed(4)}</p></div></div>
        <p className="text-xs leading-5 text-slate-600">Similarity is a geometric vector measure, not a probability, diagnosis, or clinical confidence. Heuristic cutoff: {match.h6_calibration_cutoff.toFixed(4)}.</p>
        <div className="grid gap-3 md:grid-cols-3">{match.top_patterns.map((p) => <div key={p.pattern_id} className="rounded-2xl border border-emerald-100 bg-white p-4"><div className="flex items-center justify-between"><span className="text-xs font-bold text-emerald-700">RANK {p.rank}</span><span className="font-mono text-sm font-bold text-slate-950">{p.cosine_similarity.toFixed(4)}</span></div><h4 className="mt-2 text-sm font-bold text-slate-900">{p.display_name}</h4><p className="mt-2 text-xs text-slate-500">{p.cluster_train_size} training notes · {(p.cluster_train_fraction * 100).toFixed(1)}% of cluster</p><div className="mt-3 flex flex-wrap gap-1">{p.matched_terms.map((term) => <span key={term} className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-medium text-emerald-800">{term}</span>)}</div><p className="mt-3 text-[11px] font-semibold text-slate-600">Possible inquiry prompts from corpus terms</p><div className="mt-1 flex flex-wrap gap-1">{p.corpus_frequent_unentered_terms.map((term) => <span key={term} className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{term}</span>)}</div></div>)}</div>
        <p className="text-xs text-slate-600">{match.disclaimer}</p>
      </div>}
    </section>

    <section id="patterns" className="scroll-mt-28">
      <SectionHeading eyebrow="Unsupervised clustering" title="Discovered presentation patterns" description="Pattern profiles and defining vocabulary are loaded from the backend pattern endpoint." icon={Layers} />
      <div className="mb-5 max-w-md"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={patternQuery} onChange={(e) => setPatternQuery(e.target.value)} placeholder="Search pattern names or defining terms…" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></div></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredPatterns.map((p) => <article key={p.pattern_id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><div className="flex items-start justify-between gap-3"><span className="rounded-lg bg-slate-950 px-2.5 py-1 text-xs font-bold text-emerald-300">PATTERN {p.pattern_id + 1}</span><span className="text-xs text-slate-500">{p.train_size ?? p.cluster_train_size ?? "N/A"} notes</span></div><h3 className="mt-4 text-base font-bold text-slate-950">{p.display_name}</h3><div className="mt-3 flex flex-wrap gap-1.5">{p.top_terms.map((term) => <span key={term} className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">{term}</span>)}</div><p className="mt-4 text-xs text-slate-500">{(((p.train_fraction ?? p.cluster_train_fraction) ?? 0) * 100).toFixed(1)}% of usable training corpus</p></article>)}</div>
      {!loading && filteredPatterns.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No matching patterns returned for this search.</p>}
    </section>

    <section id="evaluation" className="scroll-mt-28">
      <SectionHeading eyebrow="Model assessment" title="Scientific evaluation" description="Baseline comparisons, test-set metrics and ablation results are read from the evaluation artifact. These exploratory scores are not clinical validation." icon={BarChart3} />
      {evaluation && <div className="space-y-5">
        <div className="grid gap-4 lg:grid-cols-2"><div className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-bold text-slate-900">Specialty clustering · test representative</h3><div className="mt-5 grid grid-cols-3 gap-3"><MiniMetric label="ARI" value={specialty?.ari} /><MiniMetric label="NMI" value={specialty?.nmi} /><MiniMetric label="Purity" value={specialty?.purity} /></div><p className="mt-4 text-xs text-slate-500">n = {specialty?.n ?? "N/A"} · permutation p95 ARI = {specialty?.permutation_null?.ari_p95?.toFixed(4) ?? "N/A"} · 95% bootstrap ARI CI = {specialty?.bootstrap_ci?.ari_ci95 ? `[${specialty.bootstrap_ci.ari_ci95[0].toFixed(4)}, ${specialty.bootstrap_ci.ari_ci95[1].toFixed(4)}]` : "N/A"}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-bold text-slate-900">Baseline vs clustering model</h3><div className="mt-5 space-y-4"><CompareBar label="Specialty ARI" a={baseline?.specialty_ari} b={model?.specialty_ari} /><CompareBar label="Specialty purity" a={baseline?.specialty_purity} b={model?.specialty_purity} /><CompareBar label="Diagnosis-group ARI" a={baseline?.dx_ari} b={model?.dx_ari} /></div><div className="mt-4 flex gap-4 text-[11px] text-slate-500"><span>● Baseline</span><span className="text-emerald-700">● Clustering model</span></div></div></div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-100 p-5"><h3 className="font-bold text-slate-900">Ablation study</h3><p className="mt-1 text-xs text-slate-500">Values shown directly from the backend evaluation artifact.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{["Ablation","Input scope","Specialty ARI","Purity","Dx ARI","Silhouette"].map((x)=><th key={x} className="px-4 py-3 font-semibold">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{Object.entries(evaluation.ablations).map(([key,v])=><tr key={key}><td className="px-4 py-3 font-semibold text-slate-800">{key}</td><td className="px-4 py-3 text-slate-600">{v.description}</td><td className="px-4 py-3 font-mono">{v.specialty_ari.toFixed(4)}</td><td className="px-4 py-3 font-mono">{v.specialty_purity.toFixed(4)}</td><td className="px-4 py-3 font-mono">{v.dx_ari.toFixed(4)}</td><td className="px-4 py-3 font-mono">{v.silhouette?.toFixed(4) ?? "N/A"}</td></tr>)}</tbody></table></div></div>
      </div>}
      {!evaluation && !loading && <p className="text-sm text-slate-500">Evaluation artifact unavailable. No chart values are fabricated.</p>}
    </section>

    <section id="audit" className="scroll-mt-28">
      <SectionHeading eyebrow="Data provenance" title="Dataset audit" description="Audit report text is loaded from the backend audit artifact, not recreated in the frontend." icon={Database} />
      {audit ? <pre className="max-h-[34rem] overflow-auto whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-950 p-5 text-xs leading-6 text-slate-200 shadow-xl">{audit}</pre> : <p className="text-sm text-slate-500">Audit artifact unavailable or still loading.</p>}
    </section>
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs leading-6 text-amber-950"><strong>Research limitation:</strong> MTSamples is an English allopathic transcription corpus, not an AYUSH longitudinal patient-history dataset. Patterns are exploratory statistical groupings. Similarity is not a diagnosis, probability, treatment recommendation, or calibrated clinical confidence. Human review and independent validation remain necessary.</div>
  </div>;
}

function Field({ label, value, onChange, placeholder, multiline = false }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; multiline?: boolean }) {
  const common = "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10";
  return <div className="space-y-2"><label className="text-xs font-bold uppercase tracking-[.12em] text-slate-700">{label}</label>{multiline ? <textarea rows={4} maxLength={5000} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={common + " resize-y"} /> : <input maxLength={5000} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={common} />}</div>;
}
function MiniMetric({ label, value }: { label: string; value?: number }) { return <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</p><p className="mt-1 font-mono text-xl font-bold text-slate-950">{value?.toFixed(4) ?? "N/A"}</p></div>; }
function CompareBar({ label, a, b }: { label: string; a?: number; b?: number }) {
  return <div><div className="mb-1.5 flex justify-between text-xs"><span className="font-medium text-slate-700">{label}</span><span className="font-mono text-slate-500">{a?.toFixed(4) ?? "N/A"} / {b?.toFixed(4) ?? "N/A"}</span></div><div className="space-y-1"><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-400" style={{ width: `${Math.max(0, Math.min(100, (a ?? 0) * 100))}%` }} /></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(0, Math.min(100, (b ?? 0) * 100))}%` }} /></div></div></div>;
}
