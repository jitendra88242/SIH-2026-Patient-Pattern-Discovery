export interface PatternProfile {
  pattern_id: number;
  display_name: string;
  train_size?: number;
  cluster_train_size?: number;
  train_fraction?: number;
  cluster_train_fraction?: number;
  top_terms: string[];
  dominant_specialties?: Array<{ specialty: string; count: number; fraction: number }>;
  mapped_dx_groups?: Array<{ dx_group: string; count: number; fraction: number }>;
  exemplar_note_ids?: number[];
  exemplar_row_ids?: number[];
  mean_cosine_similarity?: number;
}

export interface MatchedPattern {
  rank: number;
  pattern_id: number;
  display_name: string;
  cosine_similarity: number;
  metric_definition: string;
  matched_terms: string[];
  corpus_frequent_unentered_terms: string[];
  corpus_frequency_note: string;
  exemplar_note_ids: number[];
  cluster_train_size: number;
  cluster_train_fraction: number;
}

export interface MatchResponse {
  status: "confident_match" | "no_confident_match";
  is_confident_match: boolean;
  best_cosine_similarity: number;
  h6_calibration_cutoff: number;
  similarity_margin: number;
  status_explanation: string;
  top_patterns: MatchedPattern[];
  normalization?: {
    applied: boolean;
    enough_symptom_evidence?: boolean;
    recognized_concepts: { concept: string; matched_phrase: string; negated: boolean }[];
    note: string;
  };
  disclaimer: string;
  model_metadata: {
    run_id: string;
    feature_set: string;
    n_clusters: number;
    representation: string;
  };
}

export interface OverviewResponse {
  project: string;
  label_status: string;
  run_mode: string;
  winning_model: string;
  n_patterns: number;
  headline_metrics: {
    baseline_specialty_ari: number;
    baseline_specialty_purity: number;
    model_specialty_ari: number;
    model_specialty_purity: number;
    model_dx_ari: number;
    model_dx_purity: number;
    h6_no_confident_match_cutoff: number;
  };
  disclaimer: string;
}

export interface BaselineComparison {
  k: number;
  specialty_purity: number;
  specialty_ari: number;
  specialty_nmi: number;
  dx_purity: number;
  dx_ari: number;
  dx_nmi: number;
}

export interface EvaluationResponse {
  manifest: {
    project: string;
    model_run_id: string;
    run_mode: string;
    preregistration_hash: string;
    winning_model_justification: string;
  };
  baseline_comparison: {
    rule_baseline_k13: BaselineComparison;
    cc_kmeans_ablation_k13: BaselineComparison;
    best_clustering_model_k10: BaselineComparison;
  };
  evaluations: {
    test_representative: {
      n_notes: number;
      k: number;
      specialty_evaluation: {
        n: number;
        purity: number;
        ari: number;
        nmi: number;
        majority_purity: number;
        silhouette?: number | null;
        permutation_null?: {
          n_permutations: number;
          purity_mean: number;
          purity_p95: number;
          empirical_p_purity: number;
          ari_mean: number;
          ari_p95: number;
          empirical_p_ari: number;
          nmi_mean: number;
          nmi_p95: number;
        };
        bootstrap_ci?: {
          n_bootstraps: number;
          purity_ci95: [number, number];
          ari_ci95: [number, number];
          nmi_ci95: [number, number];
        };
      };
      dx_group_evaluation: {
        n: number;
        purity: number;
        ari: number;
        nmi: number;
        majority_purity?: number;
        silhouette?: number | null;
        permutation_null?: {
          n_permutations: number;
          purity_mean: number;
          purity_p95: number;
          empirical_p_purity: number;
          ari_mean: number;
          ari_p95: number;
          empirical_p_ari: number;
          nmi_mean: number;
          nmi_p95: number;
        };
        bootstrap_ci?: {
          n_bootstraps: number;
          purity_ci95: [number, number];
          ari_ci95: [number, number];
          nmi_ci95: [number, number];
        };
      };
    };
  };
  ablations: Record<string, {
    description: string;
    specialty_ari: number;
    specialty_purity: number;
    dx_ari: number;
    dx_purity: number;
    silhouette?: number | null;
  }>;
  template_confound: {
    ari_clusters_vs_headers: number;
    ari_clusters_vs_specialty: number;
    confound_detected: boolean;
    conclusion: string;
  };
  sensitivity: Record<string, unknown>;
}

export interface LatentPoint {
  id: number;
  cluster_id: number;
  pattern_name: string;
  x: number;
  y: number;
  z: number;
  cosine_sim: number;
  is_confident: boolean;
  margin: number;
}

export interface LatentCentroid {
  cluster_id: number;
  pattern_name: string;
  x: number;
  y: number;
  z: number;
  train_size: number;
  train_fraction: number;
  top_terms: string[];
}

export interface Latent3DResponse {
  method: string;
  explained_variance_ratio: number[];
  total_explained_variance: number;
  n_points: number;
  n_centroids: number;
  centroids: LatentCentroid[];
  points: LatentPoint[];
  disclaimer?: string;
}
