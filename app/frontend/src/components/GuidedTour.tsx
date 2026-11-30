"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Sparkles,
  Orbit,
  Stethoscope,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle,
  HelpCircle,
} from "lucide-react";

interface GuidedTourProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToSection?: (sectionId: string) => void;
}

const TOUR_STEPS = [
  {
    step: 1,
    title: "1. Project Overview & Clinical Objective",
    subtitle: "SIH26047 · Ministry of Ayush",
    icon: Sparkles,
    targetSection: "dashboard",
    description:
      "This system investigates whether recurring clinical presentation patterns can be discovered in structured patient histories without human diagnostic labels. It extracts chief complaints, history of present illness (HPI), and review of systems (ROS) across 1,678 patient encounters, strictly excluding diagnoses to eliminate leakage.",
    highlight:
      "Label-free unsupervised learning, compared against a rule-based baseline on proxy labels.",
  },
  {
    step: 2,
    title: "2. 10 Presentation Archetypes & 3D Explorer",
    subtitle: "30D SVD Latent Representation",
    icon: Orbit,
    targetSection: "latent-space",
    description:
      "Unsupervised clustering groups clinical presentations into 10 distinct archetypes (e.g., Acute Angina, Gastrointestinal Illness, Suicidal/Psychiatric Presentation). Explore the genuine 3D PCA projection to rotate, zoom, and isolate clusters across 340 test encounters.",
    highlight:
      "Rotate the 3D space with your mouse or switch between Top View, Side View, and 2D mode.",
  },
  {
    step: 3,
    title: "3. Case Intake & Geometric Latent Matching",
    subtitle: "Zero Client Persistence Guaranteed",
    icon: Stethoscope,
    targetSection: "match-case",
    description:
      "Enter a patient presentation or choose a synthetic preset to project the text into the 30-dimensional latent space. The model measures cosine similarity against all 10 cluster centroids, displaying top matches and relevant clinical inquiry prompts.",
    highlight:
      "Similarity is a geometric angle in latent space, not clinical confidence or diagnosis probability.",
  },
];

export function GuidedTour({
  isOpen,
  onClose,
  onNavigateToSection,
}: GuidedTourProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const handleComplete = useCallback(() => {
    try {
      localStorage.setItem("sih26047_tour_completed", "true");
    } catch (e) {}
    onClose();
  }, [onClose]);

  const handleNext = useCallback(() => {
    setCurrentStep((prev) => {
      if (prev < TOUR_STEPS.length - 1) {
        const nextIdx = prev + 1;
        if (onNavigateToSection) {
          onNavigateToSection(TOUR_STEPS[nextIdx].targetSection);
        }
        return nextIdx;
      } else {
        handleComplete();
        return prev;
      }
    });
  }, [handleComplete, onNavigateToSection]);

  const handlePrev = useCallback(() => {
    setCurrentStep((prev) => {
      if (prev > 0) {
        const prevIdx = prev - 1;
        if (onNavigateToSection) {
          onNavigateToSection(TOUR_STEPS[prevIdx].targetSection);
        }
        return prevIdx;
      }
      return prev;
    });
  }, [onNavigateToSection]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleComplete();
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        handleNext();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleComplete, handleNext, handlePrev]);

  if (!isOpen) return null;

  const current = TOUR_STEPS[currentStep];
  const Icon = current.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Top Progress & Close Button */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              <Icon className="h-4 w-4" />
            </span>
            <div>
              <span className="font-mono text-[11px] font-bold text-teal-800 dark:text-teal-400 uppercase tracking-wider block">
                Guided Tour · Step {currentStep + 1} of 3
              </span>
              <span className="text-xs text-[var(--text-muted)] font-mono">
                {current.subtitle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleComplete}
            aria-label="Skip guided tour"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--canvas-subtle)] hover:text-[var(--text-primary)] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Content */}
        <div className="space-y-3">
          <h3
            id="tour-modal-title"
            className="text-lg font-bold tracking-tight text-[var(--text-primary)]"
          >
            {current.title}
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {current.description}
          </p>

          <div className="rounded-lg border border-teal-200/80 bg-teal-50/50 p-3 text-xs text-teal-950 dark:border-teal-900/40 dark:bg-teal-950/20 dark:text-teal-200 leading-snug">
            <strong>Key Insight:</strong> {current.highlight}
          </div>
        </div>

        {/* Step Indicators & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[var(--border-subtle)]">
          {/* Progress Dots */}
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setCurrentStep(idx);
                  if (onNavigateToSection) {
                    onNavigateToSection(TOUR_STEPS[idx].targetSection);
                  }
                }}
                className={`h-2 rounded-full transition-all ${
                  currentStep === idx
                    ? "w-6 bg-teal-700 dark:bg-teal-400"
                    : "w-2 bg-[var(--border-strong)] opacity-40 hover:opacity-100"
                }`}
                aria-label={`Jump to tour step ${idx + 1}`}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {currentStep > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] transition"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-800 transition active:scale-[0.98] dark:bg-teal-600 dark:hover:bg-teal-500 dark:text-slate-950"
            >
              <span>{currentStep === TOUR_STEPS.length - 1 ? "Finish Tour" : "Next Step"}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
