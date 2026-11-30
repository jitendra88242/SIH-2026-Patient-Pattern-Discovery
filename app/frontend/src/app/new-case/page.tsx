"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Stethoscope, ShieldCheck, AlertCircle, ArrowRight, RotateCcw, Loader2 } from "lucide-react";
import { matchCase } from "../../lib/api";

const PRESET_CASES = [
  {
    category: "Cardiovascular",
    label: "Acute Angina / Retrosternal Pressure",
    cc: "Substernal chest pressure and dyspnea on exertion",
    hpi: "The patient is a 64-year-old with acute onset retrosternal chest tightness radiating to the left jaw and shoulder, accompanied by diaphoresis and mild nausea beginning 2 hours prior to arrival.",
    ros: "Positive for chest discomfort and dyspnea; negative for fever, chills, cough, or hemoptysis.",
  },
  {
    category: "Gastrointestinal",
    label: "Right Lower Quadrant Abdominal Pain",
    cc: "Severe right lower quadrant abdominal pain with nausea",
    hpi: "Symptoms began 18 hours ago with periumbilical discomfort that localized to the right lower quadrant, worsening with movement and accompanied by low-grade fever and vomiting.",
    ros: "Positive for nausea and anorexia; negative for hematuria or dysuria.",
  },
  {
    category: "Respiratory",
    label: "Productive Bronchial Illness",
    cc: "Productive cough, fever, and wheezing for 4 days",
    hpi: "The patient presents with progressive shortness of breath, copious yellow sputum production, and pleuritic chest tightness following an upper respiratory viral illness.",
    ros: "Positive for cough, wheezing, and fever; negative for calf pain, swelling, or orthopnea.",
  },
];

export default function NewCasePage() {
  const router = useRouter();
  const [cc, setCc] = useState("");
  const [hpi, setHpi] = useState("");
  const [ros, setRos] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const combinedText = [cc, hpi, ros].filter(Boolean).join(" ");
  const wordCount = combinedText.trim().length > 0 ? combinedText.trim().split(/\s+/).length : 0;

  const handleApplyPreset = (preset: typeof PRESET_CASES[0]) => {
    setCc(preset.cc);
    setHpi(preset.hpi);
    setRos(preset.ros);
    setError(null);
  };

  const handleReset = () => {
    setCc("");
    setHpi("");
    setRos("");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wordCount < 3) {
      setError("Please provide at least 3 words across Chief Complaint, HPI, or ROS to match a pattern.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await matchCase({
        chief_complaint: cc,
        hpi: hpi,
        ros: ros,
      });

      // Save only ephemeral mathematical result to sessionStorage for /results visualization.
      sessionStorage.setItem("last_match_result", JSON.stringify(result));
      router.push("/results");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error connecting to matching service";
      setError(msg);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-4 space-y-1">
        <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
          <span className="font-semibold text-teal-800 dark:text-teal-400">SIH26047</span>
          <span>·</span>
          <span>Out-of-Sample Pattern Matching</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
          Patient Presentation Case Intake
        </h1>
        <p className="text-[var(--text-secondary)] text-xs">
          Enter clinical encounter text to project into 30-dimensional SVD latent geometry and compute cosine similarity against discovered presentation clusters.
        </p>
      </div>

      {/* Preset Buttons */}
      <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
          <span>Synthetic Clinical Templates (For Evaluation)</span>
          <button
            type="button"
            onClick={handleReset}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 font-normal"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          {PRESET_CASES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="text-left p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] hover:bg-[var(--surface)] hover:border-teal-500 transition text-xs"
            >
              <span className="block font-mono text-[10px] text-teal-800 dark:text-teal-400 font-semibold uppercase">
                {preset.category}
              </span>
              <span className="block font-semibold text-[var(--text-primary)] mt-0.5">
                {preset.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Intake Form */}
      <form onSubmit={handleSubmit} className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-xl p-6 shadow-sm space-y-4">
        <div className="space-y-1">
          <div className="flex justify-between items-baseline">
            <label htmlFor="cc" className="text-xs font-semibold text-[var(--text-secondary)]">
              Chief Complaint (CC)
            </label>
            <span className="text-[11px] text-[var(--text-faint)]">Primary presenting symptom</span>
          </div>
          <input
            id="cc"
            type="text"
            maxLength={2000}
            value={cc}
            onChange={(e) => setCc(e.target.value)}
            placeholder="e.g., Acute onset retrosternal chest discomfort and dyspnea on exertion..."
            className="w-full rounded-md border border-[var(--border-default)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-faint)] focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-baseline">
            <label htmlFor="hpi" className="text-xs font-semibold text-[var(--text-secondary)]">
              History of Present Illness (HPI)
            </label>
            <span className="text-[11px] text-[var(--text-faint)]">Chronology, onset, quality, relieving/aggravating factors</span>
          </div>
          <textarea
            id="hpi"
            rows={4}
            maxLength={5000}
            value={hpi}
            onChange={(e) => setHpi(e.target.value)}
            placeholder="e.g., Symptoms commenced 2 hours ago with retrosternal tightness radiating to the left arm..."
            className="w-full rounded-md border border-[var(--border-default)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-faint)] focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 resize-y"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-baseline">
            <label htmlFor="ros" className="text-xs font-semibold text-[var(--text-secondary)]">
              Review of Systems (ROS)
            </label>
            <span className="text-[11px] text-[var(--text-faint)]">Pertinent positive and negative review by organ system</span>
          </div>
          <textarea
            id="ros"
            rows={3}
            maxLength={5000}
            value={ros}
            onChange={(e) => setRos(e.target.value)}
            placeholder="e.g., Positive for diaphoresis and mild nausea; negative for syncope or calf swelling..."
            className="w-full rounded-md border border-[var(--border-default)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-faint)] focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 resize-y"
          />
        </div>

        {/* Telemetry and Submission */}
        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            <span className="font-mono tabular-nums font-semibold text-[var(--text-primary)]">
              {wordCount} words
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Zero text persisted</span>
            </span>
          </div>

          <button
            type="submit"
            disabled={loading || wordCount < 3}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white font-semibold text-xs shadow-sm transition dark:bg-teal-600 dark:hover:bg-teal-500 dark:text-slate-950"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Computing Cosine Distance...</span>
              </>
            ) : (
              <>
                <span>Compute Pattern Match</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-3 flex items-center gap-2 p-3 rounded-md border border-rose-200 bg-rose-50 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}
      </form>
    </div>
  );
}
