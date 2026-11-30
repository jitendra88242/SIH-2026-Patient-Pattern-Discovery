import {
  OverviewResponse,
  MatchResponse,
  EvaluationResponse,
  PatternProfile,
  Latent3DResponse,
} from "../types/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" && window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : "http://localhost:8000");

export async function fetchHealth(): Promise<{ status: string; artifacts_loaded: boolean; disclaimer: string }> {
  const res = await fetch(`${API_BASE}/api/health`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Health check failed with status ${res.status}`);
  return res.json();
}

export async function fetchOverview(): Promise<OverviewResponse> {
  const res = await fetch(`${API_BASE}/api/overview`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Overview fetch failed with status ${res.status}`);
  return res.json();
}

export async function fetchPatterns(): Promise<{ count: number; patterns: PatternProfile[]; disclaimer: string }> {
  const res = await fetch(`${API_BASE}/api/patterns`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Patterns fetch failed with status ${res.status}`);
  return res.json();
}

export async function fetchPatternDetail(id: number): Promise<{ pattern: PatternProfile; disclaimer: string }> {
  const res = await fetch(`${API_BASE}/api/patterns/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Pattern detail fetch failed with status ${res.status}`);
  return res.json();
}

export async function fetchEvaluation(): Promise<EvaluationResponse> {
  const res = await fetch(`${API_BASE}/api/evaluation`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Evaluation fetch failed with status ${res.status}`);
  return res.json();
}

export async function fetchAuditSummary(): Promise<{ title: string; markdown_content: string; disclaimer: string }> {
  const res = await fetch(`${API_BASE}/api/audit-summary`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Audit fetch failed with status ${res.status}`);
  return res.json();
}

export async function fetchLatent3D(): Promise<Latent3DResponse> {
  const res = await fetch(`${API_BASE}/api/latent-3d`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Latent 3D fetch failed with status ${res.status}`);
  return res.json();
}

export async function matchCase(data: {
  chief_complaint: string;
  hpi: string;
  ros: string;
}): Promise<MatchResponse> {
  const res = await fetch(`${API_BASE}/api/match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({ detail: "Unknown error occurred" }));
    throw new Error(errorBody.detail || `Matching request failed with status ${res.status}`);
  }
  return res.json();
}
