"use client";

import React from "react";
import { Database, ShieldCheck, FileText, CheckCircle2, AlertTriangle, Layers } from "lucide-react";

export default function AuditPage() {
  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
          <Database className="w-3.5 h-3.5" />
          <span>Section 1 &bull; Gate 1 Dataset Quality Audit</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          MTSamples Dataset Audit &amp; Extraction Provenance
        </h1>
        <p className="text-slate-600 text-sm max-w-2xl">
          Complete transparent accounting of raw records, parsing exclusions, label mapping, and data integrity safeguards.
        </p>
      </div>

      {/* SHA-256 Verification Badge */}
      <div className="bg-slate-900 text-slate-200 rounded-xl p-5 border border-slate-800 space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-white font-bold text-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Raw Dataset Integrity Verified (SHA-256 Match)</span>
          </div>
          <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold text-[11px]">
            PASS (SHA-256 MATCH)
          </span>
        </div>
        <div className="font-mono text-[11px] text-slate-400 break-all">
          Data/mtsamples.csv: a92cb78569f460606661ee7da50c92305b60d0fac2be4b06c8d2de0f234612d4
        </div>
        <p className="text-[11px] text-slate-400">
          Source: Kaggle <code>tboyle10/medicaltranscriptions</code>. Unchanged before and after every pipeline execution.
        </p>
      </div>

      {/* Exact Reconciliation Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Exact Dataset Reconciliation (4,999 Total Records)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every raw note is strictly accounted for without silent omission or data invention.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold text-[11px] border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Record Count</th>
                <th className="px-4 py-3">% of Total</th>
                <th className="px-4 py-3">Audit Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr className="bg-emerald-50/60 font-semibold text-emerald-950">
                <td className="px-4 py-3 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Usable Presentation Notes (H2 Criteria)</span>
                </td>
                <td className="px-4 py-3 font-mono text-emerald-800">1,678</td>
                <td className="px-4 py-3 font-mono text-emerald-800">33.6%</td>
                <td className="px-4 py-3 text-emerald-800">GO WITH LIMITATIONS (&ge; 500)</td>
              </tr>
              <tr>
                <td className="px-4 py-3">Operative / Procedural Dictations (Excluded)</td>
                <td className="px-4 py-3 font-mono">1,084</td>
                <td className="px-4 py-3 font-mono">21.7%</td>
                <td className="px-4 py-3 text-slate-500">Excluded (No Presentation History)</td>
              </tr>
              <tr>
                <td className="px-4 py-3">No Usable Header Parsed (Excluded)</td>
                <td className="px-4 py-3 font-mono">1,152</td>
                <td className="px-4 py-3 font-mono">23.0%</td>
                <td className="px-4 py-3 text-slate-500">Excluded (Missing CC / HPI)</td>
              </tr>
              <tr>
                <td className="px-4 py-3">Brief Presentation Text (&lt; 15 words)</td>
                <td className="px-4 py-3 font-mono">1,067</td>
                <td className="px-4 py-3 font-mono">21.3%</td>
                <td className="px-4 py-3 text-slate-500">Excluded (Insufficient Text)</td>
              </tr>
              <tr>
                <td className="px-4 py-3">Verbatim Diagnosis in Presentation (Leakage Guard)</td>
                <td className="px-4 py-3 font-mono">18</td>
                <td className="px-4 py-3 font-mono">0.4%</td>
                <td className="px-4 py-3 text-slate-500">Excluded (Prevent Diagnostic Leakage)</td>
              </tr>
              <tr className="bg-slate-50 font-bold text-slate-900">
                <td className="px-4 py-3">Total Raw MTSamples Rows</td>
                <td className="px-4 py-3 font-mono">4,999</td>
                <td className="px-4 py-3 font-mono">100.0%</td>
                <td className="px-4 py-3 text-emerald-700">1,678 + 3,321 = 4,999 (RECONCILED)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Decision Gates & Labels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase">
            <Layers className="w-4 h-4 text-emerald-600" />
            <span>Gate 1 Decision: GO WITH LIMITATIONS</span>
          </div>
          <p className="text-xs text-slate-600">
            Per Project Heuristic H1, usable presentation notes count (1,678) exceeds the minimum 500 threshold. Proceeded with full disclosure of transcription corpus limitations.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Label Status: PROVISIONAL</span>
          </div>
          <p className="text-xs text-slate-600">
            Human verification sample (n=80 notes in Stratum B) is pending. Label status remains PROVISIONAL. <code>medical_specialty</code> serves as primary proxy label; <code>dx_group</code> serves as secondary label.
          </p>
        </div>
      </div>

      {/* AYUSH Limitation Card */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 text-xs text-amber-950 space-y-2">
        <div className="flex items-center gap-2 font-bold text-amber-900">
          <FileText className="w-4 h-4 text-amber-700" />
          <span>AYUSH Scope Disclosure &amp; Corpus Limitation</span>
        </div>
        <p className="leading-relaxed">
          The MTSamples dataset contains English allopathic medical transcription samples. It does not contain AYUSH clinical concepts such as Prakriti, Dashavidha Pariksha, Dhatu, or Nadi Pariksha. This software is an exploratory decision-support prototype demonstrating unsupervised presentation pattern discovery architecture. No AYUSH clinical validation claims are made.
        </p>
      </div>
    </div>
  );
}

