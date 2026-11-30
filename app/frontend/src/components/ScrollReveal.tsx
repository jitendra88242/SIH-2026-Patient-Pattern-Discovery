"use client";

import React, { useEffect, useRef, useState } from "react";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number; // millisecond transition delay for stagger
  distance?: number; // translateY distance in px, default 22
  duration?: number; // transition duration in ms, default 700
  threshold?: number; // intersection threshold, default 0.08
  as?: React.ElementType;
  style?: React.CSSProperties;
}

/**
 * Premium Soft Rise Entrance component (IntersectionObserver-based).
 * Reference: soft-rise-entrance-for-analytics
 * - Smoothly rises from below and fades in once entering viewport.
 * - Animates strictly ONCE and unobserves to prevent replaying on every scroll.
 * - GPU-accelerated via translate3d & opacity.
 * - Fully respects prefers-reduced-motion.
 */
export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  distance = 22,
  duration = 700,
  threshold = 0.08,
  as: Component = "div",
  style = {},
}: ScrollRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // If reduced motion is requested, immediately display
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setIsVisible(true);
      return;
    }

    const el = ref.current;
    if (!el) return;

    // Check if IntersectionObserver is available
    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          // Animate only once when entering viewport: immediately unobserve
          observer.unobserve(entry.target);
        }
      },
      {
        threshold,
        rootMargin: "0px 0px -30px 0px",
      }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [threshold]);

  return (
    <Component
      ref={ref}
      style={{
        ...style,
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`,
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
        transform: isVisible
          ? "translate3d(0, 0, 0)"
          : `translate3d(0, ${distance}px, 0)`,
        opacity: isVisible ? 1 : 0,
      }}
      className={`transition-[opacity,transform] will-change-[transform,opacity] ${className}`}
    >
      {children}
    </Component>
  );
}
