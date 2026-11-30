"use client";

import React, { useEffect, useState } from "react";
import { fetchAuditSummary } from "../../lib/api";
import { DatasetAuditViewer } from "../../components/DatasetAuditViewer";
import { ShieldAlert } from "lucide-react";

export default function AuditPage() {
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuditSummary()
      .then((result) => setContent(result.markdown_content))
      .catch((err) => setError(err instanceof Error ? err.message : "Dataset audit API unavailable"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--text-muted)] animate-pulse">
        Loading dataset exclusion audit from backend service...
      </div>
    );
  }

  if (error || content === null) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"
      >
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          <span>Audit Artifact Notice</span>
        </div>
        <p className="mt-1">
          {error || "Dataset audit artifact unavailable. No hardcoded summary is displayed."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[var(--border-subtle)] pb-4 space-y-1">
        <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
          <span className="font-semibold text-teal-800 dark:text-teal-400">SIH26047</span>
          <span>·</span>
          <span>Data Provenance & Frozen Gate 2 Audit</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight">
          MTSamples Corpus Audit & Exclusion
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          Content retrieved dynamically from backend artifact; no client-side synthetic summary.
        </p>
      </div>

      <DatasetAuditViewer auditContent={content} loading={false} />
    </div>
  );
}
