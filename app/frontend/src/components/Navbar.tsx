"use client";

import React, { useEffect, useState } from "react";
import { Activity, Stethoscope, Layers, BarChart3, Database } from "lucide-react";

const links = [
  { href: "#dashboard", label: "Dashboard", icon: Activity },
  { href: "#match-case", label: "Match Case", icon: Stethoscope },
  { href: "#patterns", label: "Patterns", icon: Layers },
  { href: "#evaluation", label: "Evaluation", icon: BarChart3 },
  { href: "#audit", label: "Dataset Audit", icon: Database },
];

export function Navbar() {
  const [active, setActive] = useState("dashboard");

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-20% 0px -65% 0px", threshold: [0, 0.15, 0.4] });
    links.forEach((link) => {
      const section = document.getElementById(link.href.slice(1));
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 shadow-sm shadow-slate-900/[.03] backdrop-blur-xl">
    <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
      <button onClick={() => scrollTo("dashboard")} className="flex min-w-0 items-center gap-3 text-left">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-lg font-bold text-emerald-300 shadow-lg">अ</span>
        <span className="min-w-0"><span className="block truncate text-sm font-extrabold tracking-tight text-slate-950 sm:text-base">SIH26047 Pattern Discovery</span><span className="hidden text-[10px] font-semibold uppercase tracking-[.12em] text-slate-500 sm:block">Ministry of Ayush · Research Prototype</span></span>
      </button>
      <nav className="hidden items-center gap-1 lg:flex">{links.map(({ href, label, icon: Icon }) => <button key={href} onClick={() => scrollTo(href.slice(1))} className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${active === href.slice(1) ? "bg-slate-950 text-emerald-300 shadow-md" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}><Icon className="h-4 w-4" />{label}</button>)}</nav>
      <button onClick={() => scrollTo("match-case")} className="shrink-0 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-md shadow-emerald-500/15 transition hover:bg-emerald-400 sm:px-4">Intake Case <span className="hidden sm:inline">↗</span></button>
    </div>
    <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 lg:hidden">{links.map(({ href, label, icon: Icon }) => <button key={href} onClick={() => scrollTo(href.slice(1))} className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold ${active === href.slice(1) ? "bg-slate-950 text-emerald-300" : "text-slate-600 hover:bg-slate-100"}`}><Icon className="h-3.5 w-3.5" />{label}</button>)}</nav>
  </header>;
}
