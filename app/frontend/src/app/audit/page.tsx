"use client";

import React, { useEffect, useState } from "react";
import { fetchAuditSummary } from "../../lib/api";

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

  if (loading) return <p className="text-sm text-slate-500">Loading dataset audit...</p>;
  if (error || content === null) return <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">Dataset audit unavailable: {error || "No audit content returned"}. No hardcoded audit figures are displayed.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">Dataset audit</h1>
      <p className="text-sm text-slate-600">Content is retrieved from the backend audit artifact; it is not a separately hardcoded frontend summary.</p>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-5 text-xs leading-relaxed text-slate-700">{content}</pre>
    </div>
  );
}
