"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Layers, Search, ArrowRight, Tag, Users, CheckCircle2, Stethoscope } from "lucide-react";
import { fetchPatterns } from "../../lib/api";
import { PatternProfile } from "../../types/api";

export default function PatternsPage() {
  const [patterns, setPatterns] = useState<PatternProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedPattern, setSelectedPattern] = useState<PatternProfile | null>(null);

  useEffect(() => {
    fetchPatterns()
      .then((res) => {
        setPatterns(res.patterns || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to load patterns from the API.");
        setLoading(false);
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

      {loading && <p className="text-sm text-slate-500">Loading patterns from the API...</p>}
      {error && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Pattern data unavailable: {error}. No offline sample data is displayed.</div>}
      {!loading && !error && patterns.length === 0 && <p className="text-sm text-slate-600">The API returned no pattern profiles.</p>}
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
      {!loading && !error && patterns.length > 0 && <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
      </div>}

      {!loading && !error && filtered.length === 0 && (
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

