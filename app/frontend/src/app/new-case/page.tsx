"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Stethoscope, Sparkles, ShieldCheck, AlertCircle, ArrowRight, RotateCcw } from "lucide-react";
import { matchCase } from "../../lib/api";

const PRESET_CASES = [
  {
    label: "Cardiovascular / Angina",
    cc: "Substernal chest pressure and dyspnea on exertion",
    hpi: "The patient is a 64-year-old with acute onset retrosternal chest tightness radiating to the left jaw and shoulder, accompanied by diaphoresis and mild nausea beginning 2 hours prior to arrival.",
    ros: "Positive for chest discomfort and dyspnea; negative for fever, chills, cough, or hemoptysis.",
  },
  {
    label: "Gastrointestinal / Abdominal",
    cc: "Severe right lower quadrant abdominal pain with nausea",
    hpi: "Symptoms began 18 hours ago with periumbilical discomfort that localized to the right lower quadrant, worsening with movement and accompanied by low-grade fever and vomiting.",
    ros: "Positive for nausea and anorexia; negative for hematuria or dysuria.",
  },
  {
    label: "Respiratory / Bronchial",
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
  const isTooShort = wordCount < 3 && combinedText.length > 0;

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
      // Patient input text is never saved to sessionStorage, localStorage, or cookies.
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
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
          <Stethoscope className="w-3.5 h-3.5" />
          <span>Case Intake &bull; Out-of-Sample Pattern Matching</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Patient Presentation Case Intake
        </h1>
        <p className="text-slate-600 text-sm">
          Enter presenting clinical history to compute geometric cosine distance against all 10 discovered presentation patterns.
        </p>
      </div>

      {/* Preset Buttons */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>Synthetic Demo Presets (Illustrative Mock Cases &bull; Not Real Patient Records)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESET_CASES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-emerald-500 hover:text-emerald-700 text-xs font-medium shadow-sm transition-all"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium flex items-center gap-1 ml-auto"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Chief Complaint */}
        <div className="space-y-1.5">
          <label htmlFor="cc" className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
            Chief Complaint (CC)
          </label>
          <input
            id="cc"
            type="text"
            value={cc}
            onChange={(e) => setCc(e.target.value)}
            placeholder="Primary presenting symptom or reason for encounter..."
            maxLength={5000}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-colors"
          />
        </div>

        {/* History of Present Illness (HPI) */}
        <div className="space-y-1.5">
          <label htmlFor="hpi" className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
            History of Present Illness (HPI)
          </label>
          <textarea
            id="hpi"
            rows={4}
            value={hpi}
            onChange={(e) => setHpi(e.target.value)}
            placeholder="Chronological course, symptom onset, quality, severity, aggravating and relieving factors..."
            maxLength={5000}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-colors"
          />
        </div>

        {/* Review of Systems (ROS) */}
        <div className="space-y-1.5">
          <label htmlFor="ros" className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
            Review of Systems (ROS)
          </label>
          <textarea
            id="ros"
            rows={2}
            value={ros}
            onChange={(e) => setRos(e.target.value)}
            placeholder="Pertinent positive and negative symptom findings by organ system..."
            maxLength={5000}
            className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-colors"
          />
        </div>

        {/* Word count & validation indicator */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <div className="flex items-center gap-1.5">
            <span className={`font-mono font-semibold ${isTooShort ? "text-amber-600" : "text-slate-700"}`}>
              {wordCount} words
            </span>
            {isTooShort && (
              <span className="text-amber-600 font-medium">(minimum 3 words required)</span>
            )}
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Zero text persistence</span>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={loading || wordCount < 3}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-sm transition-all"
          >
            {loading ? (
              <span>Projecting geometry...</span>
            ) : (
              <>
                <span>Match Presentation Pattern</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

