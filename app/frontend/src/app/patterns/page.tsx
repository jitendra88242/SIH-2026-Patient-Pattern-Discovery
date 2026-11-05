"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Layers, Search, ArrowRight, Tag, Users, CheckCircle2, Stethoscope } from "lucide-react";
import { fetchPatterns } from "../../lib/api";
import { PatternProfile } from "../../types/api";

// Fallback profiles from models/pattern_profiles.json for static/offline resilience
const FALLBACK_PATTERNS: PatternProfile[] = [
  { pattern_id: 0, display_name: "Pattern 1: circumcision, otitis, congestion, mom", train_size: 110, train_fraction: 0.0822, top_terms: ["circumcision", "otitis", "congestion", "mom", "acting", "feeding"], exemplar_row_ids: [4595, 1948, 1884] },
  { pattern_id: 1, display_name: "Pattern 2: respect, suicidal, epilepsy, paranoid", train_size: 165, train_fraction: 0.1233, top_terms: ["respect", "suicidal", "epilepsy", "paranoid", "drugs", "thoughts"], exemplar_row_ids: [4158, 1776, 2802] },
  { pattern_id: 2, display_name: "Pattern 3: aphasia, toilet, altered, staff", train_size: 89, train_fraction: 0.0665, top_terms: ["aphasia", "toilet", "altered", "staff", "emergency", "ambulance"], exemplar_row_ids: [4339, 4426, 4402] },
  { pattern_id: 3, display_name: "Pattern 4: rhinitis, allergic, obstruction, turbinate", train_size: 124, train_fraction: 0.0927, top_terms: ["rhinitis", "allergic", "obstruction", "turbinate", "nasal", "septum"], exemplar_row_ids: [1560, 4802, 1492] },
  { pattern_id: 4, display_name: "Pattern 5: spine, flexion, lumbar, paresthesias", train_size: 212, train_fraction: 0.1584, top_terms: ["spine", "flexion", "lumbar", "paresthesias", "radicular", "disc"], exemplar_row_ids: [3900, 4018, 204] },
  { pattern_id: 5, display_name: "Pattern 6: coronary, angina, dyspnea, catheterization", train_size: 178, train_fraction: 0.1330, top_terms: ["coronary", "angina", "dyspnea", "catheterization", "stent", "infarction"], exemplar_row_ids: [2727, 2699, 2736] },
  { pattern_id: 6, display_name: "Pattern 7: abdominal, quadrant, nausea, vomiting", train_size: 195, train_fraction: 0.1457, top_terms: ["abdominal", "quadrant", "nausea", "vomiting", "tenderness", "bowel"], exemplar_row_ids: [2928, 3012, 2901] },
  { pattern_id: 7, display_name: "Pattern 8: hematuria, dysuria, prostate, bladder", train_size: 102, train_fraction: 0.0762, top_terms: ["hematuria", "dysuria", "prostate", "bladder", "voiding", "calculus"], exemplar_row_ids: [4912, 4955, 4880] },
  { pattern_id: 8, display_name: "Pattern 9: laceration, fracture, contusion, suture", train_size: 141, train_fraction: 0.1054, top_terms: ["laceration", "fracture", "contusion", "suture", "trauma", "fall"], exemplar_row_ids: [2104, 2156, 2190] },
  { pattern_id: 9, display_name: "Pattern 10: cough, fever, sputum, wheezing", train_size: 122, train_fraction: 0.0912, top_terms: ["cough", "fever", "sputum", "wheezing", "congestion", "rales"], exemplar_row_ids: [3612, 3650, 3688] },
];

export default function PatternsPage() {
  const [patterns, setPatterns] = useState<PatternProfile[]>(FALLBACK_PATTERNS);
  const [search, setSearch] = useState("");
  const [selectedPattern, setSelectedPattern] = useState<PatternProfile | null>(null);

  useEffect(() => {
    fetchPatterns()
      .then((res) => {
        if (res.patterns && res.patterns.length > 0) {
          setPatterns(res.patterns);
        }
      })
      .catch((err) => {
        console.warn("Using fallback pattern profiles:", err.message);
      });
  }, []);

  const filtered = patterns.filter((p) => {
    const q = search.toLowerCase();
    const nameMatch = p.display_name.toLowerCase().includes(q);
    const termMatch = p.top_terms.some((t) => t.toLowerCase().includes(q));
    return nameMatch || termMatch;
  });

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md mb-2">
            <Layers className="w-3.5 h-3.5" />
            <span>Unsupervised Clustering &bull; k = 10 Discovered Presentation Patterns</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Discovered Patient Presentation Patterns
          </h1>
          <p className="text-slate-600 text-sm mt-1 max-w-2xl">
            Recurring presentation archetypes discovered from patient histories (Chief Complaint + HPI + ROS) using TF-IDF and 30-dimensional SVD latent geometry.
          </p>
        </div>

        <Link
          href="/new-case"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-colors shrink-0"
        >
          <Stethoscope className="w-4 h-4" />
          <span>Match a New Case</span>
        </Link>
      </div>

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by term (e.g. dyspnea, spine, cough, otitis)..."
          className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent shadow-sm"
        />
      </div>

      {/* Patterns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((pattern) => {
          const size = pattern.train_size ?? pattern.cluster_train_size ?? 0;
          const fraction = pattern.train_fraction ?? pattern.cluster_train_fraction ?? 0;
          const exemplars = pattern.exemplar_row_ids ?? pattern.exemplar_note_ids ?? [];

          return (
            <div
              key={pattern.pattern_id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">
                      #{pattern.pattern_id + 1}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {pattern.display_name}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    {size} notes
                  </span>
                  <span>&bull;</span>
                  <span>{(fraction * 100).toFixed(1)}% of corpus</span>
                </div>

                {/* Top Defining Terms */}
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    <span>Top Defining Terms</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pattern.top_terms.map((term) => (
                      <span
                        key={term}
                        className="px-2 py-0.5 text-xs bg-slate-100 text-slate-700 font-medium rounded-md hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                      >
                        {term}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Exemplar References Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Exemplar Note IDs:{" "}
                  <span className="font-mono text-slate-700 font-semibold">
                    {exemplars.slice(0, 3).join(", ")}
                  </span>
                </span>
                <button
                  onClick={() => setSelectedPattern(pattern)}
                  className="text-emerald-600 hover:text-emerald-700 font-semibold inline-flex items-center gap-1"
                >
                  <span>Details</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
          <p className="text-slate-500 text-sm">No presentation patterns matched &ldquo;{search}&rdquo;.</p>
        </div>
      )}

      {/* Detail Modal */}
      {selectedPattern && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  Pattern ID: {selectedPattern.pattern_id}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  {selectedPattern.display_name}
                </h2>
              </div>
              <button
                onClick={() => setSelectedPattern(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-semibold p-1"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                <div className="text-xs font-semibold text-slate-500 uppercase">Cluster Statistics</div>
                <div className="text-xs text-slate-700">
                  Size: <strong>{selectedPattern.train_size ?? selectedPattern.cluster_train_size} training notes</strong> ({(
                    (selectedPattern.train_fraction ?? selectedPattern.cluster_train_fraction ?? 0) * 100
                  ).toFixed(1)}% of usable training set)
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase mb-2">Defining Vocabulary</div>
                <div className="flex flex-wrap gap-2">
                  {selectedPattern.top_terms.map((t) => (
                    <span key={t} className="px-2.5 py-1 bg-emerald-50 text-emerald-800 font-medium rounded-lg text-xs border border-emerald-200">
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Representative Note IDs</div>
                <p className="text-xs text-slate-600 font-mono">
                  {(selectedPattern.exemplar_row_ids ?? selectedPattern.exemplar_note_ids ?? []).join(", ")}
                </p>
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
                <strong>Exploratory Pattern Notice:</strong> This cluster represents an unsupervised statistical grouping of presentation histories in the MTSamples transcription corpus. It is not an ICD diagnostic code.
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedPattern(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

