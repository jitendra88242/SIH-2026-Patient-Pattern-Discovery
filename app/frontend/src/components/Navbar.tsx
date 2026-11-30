"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Stethoscope,
  Layers,
  BarChart3,
  Database,
  ArrowUpRight,
  Orbit,
  GitCompare,
  HelpCircle,
  Cpu,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const links = [
  { href: "#dashboard", label: "Overview", icon: Activity },
  { href: "#methodology", label: "Pipeline", icon: Cpu },
  { href: "#latent-space", label: "3D Explorer", icon: Orbit },
  { href: "#match-case", label: "Case Intake", icon: Stethoscope },
  { href: "#patterns", label: "Patterns", icon: Layers },
  { href: "#compare-patterns", label: "Compare", icon: GitCompare },
  { href: "#evaluation", label: "Evaluation", icon: BarChart3 },
  { href: "#audit", label: "Data Audit", icon: Database },
];

export function Navbar() {
  const [active, setActive] = useState<string>("dashboard");
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
      if (window.scrollY < 120) {
        setActive("dashboard");
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 120) {
          setActive("dashboard");
          return;
        }

        const visibleEntries = entries.filter((entry) => entry.isIntersecting);
        if (visibleEntries.length > 0) {
          const topVisible = visibleEntries.sort((a, b) => {
            const aTop = Math.abs(a.boundingClientRect.top);
            const bTop = Math.abs(b.boundingClientRect.top);
            return aTop - bTop;
          })[0];
          if (topVisible?.target?.id) {
            setActive(topVisible.target.id);
          }
        }
      },
      {
        rootMargin: "-10% 0px -50% 0px",
        threshold: [0, 0.2, 0.4],
      }
    );

    links.forEach((link) => {
      const section = document.getElementById(link.href.slice(1));
      if (section) observer.observe(section);
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      observer.disconnect();
    };
  }, []);

  const scrollTo = (id: string) => {
    setActive(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-200 border-b ${isScrolled
          ? "border-[var(--border-default)] bg-[var(--surface-overlay)] shadow-sm backdrop-blur-md"
          : "border-[var(--border-subtle)] bg-[var(--surface)]"
        }`}
    >
      <div className="mx-auto flex h-16 lg:h-[4.25rem] max-w-7xl items-center justify-between gap-3 lg:gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand / Institution header */}
        <button
          onClick={() => scrollTo("dashboard")}
          className="flex items-center gap-2.5 sm:gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-lg group shrink-0 min-w-0"
          aria-label="Navigate to dashboard overview"
        >
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-teal-400 font-bold text-base sm:text-lg shadow-sm ring-1 ring-slate-800 dark:bg-slate-800 dark:text-teal-300">
            अ
          </div>
          <div className="min-w-0">
            <span className="block text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)] leading-tight group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors whitespace-nowrap">
              Patient Pattern Discovery
            </span>
            <span className="block font-mono text-[11px] sm:text-xs text-[var(--text-muted)] leading-tight whitespace-nowrap">
              SIH26047 · Ministry of Ayush
            </span>
          </div>
        </button>

        {/* Desktop Navigation */}
        <nav
          className="hidden 2xl:flex items-center gap-1.5"
          aria-label="Primary sections"
        >
          {links.map(({ href, label, icon: Icon }) => {
            const sectionId = href.slice(1);
            const isActive = active === sectionId;
            return (
              <button
                key={href}
                onClick={() => scrollTo(sectionId)}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 xl:px-3 py-1.5 text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap ${isActive
                    ? "text-[var(--text-primary)] bg-[var(--canvas-subtle)] shadow-[inset_0_-2px_0_var(--clinical-teal)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] hover:text-[var(--text-primary)]"
                  }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 xl:h-4 xl:w-4 shrink-0 ${isActive
                      ? "text-teal-700 dark:text-teal-300"
                      : "text-[var(--text-muted)]"
                    }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Action Cluster */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("open-guided-tour"));
              }
            }}
            aria-label="Start guided tour"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] hover:text-[var(--text-primary)] transition whitespace-nowrap"
          >
            <HelpCircle className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
            <span>Tour</span>
          </button>
          <ThemeToggle />
          <button
            onClick={() => scrollTo("match-case")}
            className="inline-flex items-center gap-1.5 btn-primary !px-3.5 !py-2 whitespace-nowrap"
          >
            <span>Match Case</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>

      {/* Mobile Horizontal Sub-bar */}
      <nav
        className="flex gap-2 overflow-x-auto border-t border-[var(--border-subtle)] px-4 py-2 scrollbar-none 2xl:hidden bg-[var(--surface)] items-center"
        aria-label="Mobile section navigation"
      >
        {links.map(({ href, label, icon: Icon }) => {
          const sectionId = href.slice(1);
          const isActive = active === sectionId;
          return (
            <button
              key={href}
              onClick={() => scrollTo(sectionId)}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap min-h-[34px] ${isActive
                  ? "text-[var(--text-primary)] bg-[var(--canvas-subtle)] font-bold shadow-[inset_0_-2px_0_var(--clinical-teal)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)]"
                }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
