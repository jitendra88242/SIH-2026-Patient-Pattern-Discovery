"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Sparkles, Check, Clock, Database } from "lucide-react";

export interface SuggestionGroup {
  category: string;
  badge?: string;
  icon?: "clock" | "corpus";
  items: string[];
}

interface AutocompleteFieldProps {
  label: string;
  fieldId: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  rows?: number;
  suggestions?: string[];
  groups?: SuggestionGroup[];
  helperText?: string;
  simpleQuestion?: string;
  exampleText?: string;
}

export function AutocompleteField({
  label,
  fieldId,
  value,
  onChange,
  placeholder,
  rows = 3,
  suggestions,
  groups,
  helperText,
  simpleQuestion,
  exampleText,
}: AutocompleteFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // The query is the phrase the user is currently typing (the tail of the text),
  // never the whole narrative. Selecting a suggestion replaces only that tail.
  const normalizedGroups: SuggestionGroup[] = React.useMemo(
    () =>
      groups && groups.length > 0
        ? groups
        : suggestions && suggestions.length > 0
        ? [{ category: "Example phrasings", items: suggestions, icon: "corpus" as const }]
        : [],
    [groups, suggestions]
  );

  const { filteredGroups, flatItems, currentQuery, tailStart } = React.useMemo(() => {
    const none = { filteredGroups: [] as SuggestionGroup[], flatItems: [] as string[], currentQuery: "", tailStart: value.length };
    if (normalizedGroups.length === 0 || /\s$/.test(value)) return none;

    // Current sentence/clause fragment, then progressively shorter word tails.
    const boundary = Math.max(
      value.lastIndexOf("\n"),
      value.lastIndexOf(". "),
      value.lastIndexOf("; ")
    );
    const fragStart = boundary === -1 ? 0 : boundary + (value[boundary] === "\n" ? 1 : 2);
    const fragment = value.slice(fragStart);
    const words = fragment.split(/(\s+)/); // keeps whitespace tokens
    for (let take = Math.min(4, Math.ceil(words.length / 2)); take >= 1; take--) {
      const tailWords = words.slice(words.length - (2 * take - 1));
      const tail = tailWords.join("");
      const q = tail.trim().toLowerCase();
      if (q.length < 2) continue;

      const resultGroups: SuggestionGroup[] = [];
      const flat: string[] = [];
      for (const grp of normalizedGroups) {
        const starts = grp.items.filter((x) => x.toLowerCase().startsWith(q) && x.toLowerCase() !== q);
        const includes = grp.items.filter(
          (x) => !x.toLowerCase().startsWith(q) && x.toLowerCase().includes(q)
        );
        const combined = [...starts, ...includes].slice(0, 5);
        if (combined.length > 0) {
          resultGroups.push({ category: grp.category, badge: grp.badge, icon: grp.icon, items: combined });
          flat.push(...combined);
        }
      }
      if (flat.length > 0) {
        return {
          filteredGroups: resultGroups,
          flatItems: flat,
          currentQuery: q,
          tailStart: value.length - tail.length + (tail.length - tail.trimStart().length),
        };
      }
    }
    return none;
  }, [value, normalizedGroups]);

  // Highlight matching substring
  const renderHighlighted = (text: string) => {
    if (!currentQuery) return text;
    const lower = text.toLowerCase();
    const idx = lower.indexOf(currentQuery);
    if (idx === -1) return text;

    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + currentQuery.length);
    const after = text.slice(idx + currentQuery.length);

    return (
      <>
        {before}
        <strong className="font-semibold text-teal-800 dark:text-teal-300 underline decoration-teal-500/50">
          {match}
        </strong>
        {after}
      </>
    );
  };

  const handleSelect = useCallback(
    (suggestion: string) => {
      onChange(value.slice(0, tailStart) + suggestion);
      setIsOpen(false);
      setHighlightedIndex(-1);
      textareaRef.current?.focus();
    },
    [onChange, value, tailStart]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isOpen || flatItems.length === 0) {
      if (e.key === "ArrowDown" && flatItems.length > 0) {
        setIsOpen(true);
        setHighlightedIndex(0);
        e.preventDefault();
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < flatItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : flatItems.length - 1));
    } else if (e.key === "Enter" && !e.shiftKey) {
      if (highlightedIndex >= 0 && highlightedIndex < flatItems.length) {
        e.preventDefault();
        handleSelect(flatItems[highlightedIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasSuggestions = isOpen && flatItems.length > 0;

  return (
    <div
      ref={containerRef}
      className={`relative space-y-2 transition-all ${
        hasSuggestions ? "z-30" : "z-auto"
      }`}
    >
      {/* Label and Simple Question */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
        <div>
          <label
            htmlFor={fieldId}
            className="block text-sm font-bold text-[var(--text-primary)]"
          >
            {label}
          </label>
          {simpleQuestion && (
            <p className="text-sm text-[var(--text-secondary)] font-medium mt-0.5">
              {simpleQuestion}
            </p>
          )}
        </div>
        {helperText && (
          <span className="text-xs font-mono text-[var(--text-muted)] shrink-0">
            {helperText}
          </span>
        )}
      </div>

      {/* Input Textarea with Positioning Wrapper */}
      <div className="relative">
        <textarea
          ref={textareaRef}
          id={fieldId}
          rows={rows}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(-1);
          }}
          onFocus={() => {
            if (flatItems.length > 0) setIsOpen(true);
          }}
          onBlur={(e) => {
            // Close dropdown if focus moves outside the container (e.g. tabbing to next field)
            if (!containerRef.current?.contains(e.relatedTarget as Node)) {
              setIsOpen(false);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={`${fieldId}-suggestions`}
          aria-expanded={hasSuggestions}
          className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--surface)] px-4 py-3 text-sm sm:text-base text-[var(--text-primary)] placeholder-[var(--text-faint)] focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 dark:border-[var(--border-subtle)] dark:focus:border-teal-500 dark:focus:ring-teal-500 transition-colors resize-y leading-relaxed"
        />

        {/* Suggestion Indicator Pill */}
        {flatItems.length > 0 && isOpen && (
          <div className="absolute top-3 right-3 pointer-events-none hidden sm:flex items-center gap-1.5 text-xs font-mono text-teal-800 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/80 px-2.5 py-1 rounded-md border border-teal-200 dark:border-teal-900/60 shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            <span>{flatItems.length} suggestions (↑↓ Enter)</span>
          </div>
        )}

        {/* Autocomplete Dropdown Listbox (renders ONLY when matches exist to avoid obstructing fields) */}
        {hasSuggestions && (
          <div
            id={`${fieldId}-suggestions`}
            role="listbox"
            className="absolute top-full left-0 right-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--surface-raised)] shadow-2xl py-1.5 backdrop-blur-md animate-in fade-in slide-in-from-top-1 duration-150"
          >
            {filteredGroups.map((group, groupIdx) => {
              return (
                <div key={group.category} className={groupIdx > 0 ? "border-t border-[var(--border-subtle)] mt-1.5 pt-1.5" : ""}>
                  {/* Category Header */}
                  <div className="px-3.5 py-1.5 text-xs font-mono font-bold uppercase tracking-wider text-teal-800 dark:text-teal-400 bg-[var(--canvas-subtle)] flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      {group.icon === "clock" ? (
                        <Clock className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                      ) : (
                        <Database className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
                      )}
                      <span>{group.category}</span>
                    </span>
                    <span className="text-[11px] font-normal text-[var(--text-muted)]">
                      {group.badge || "Suggestions"}
                    </span>
                  </div>

                  {/* Group Items */}
                  {group.items.map((suggestion) => {
                    const globalIdx = flatItems.indexOf(suggestion);
                    const isSelected = globalIdx === highlightedIndex;

                    return (
                      <button
                        key={suggestion}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelect(suggestion)}
                        onMouseEnter={() => setHighlightedIndex(globalIdx)}
                        className={`w-full text-left px-4 py-2.5 text-sm sm:text-[15px] flex items-center justify-between gap-3 transition-colors ${
                          isSelected
                            ? "bg-teal-50 text-teal-950 dark:bg-teal-950/70 dark:text-teal-100 font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span className="line-clamp-2 leading-relaxed">
                          {renderHighlighted(suggestion)}
                        </span>
                        {isSelected && (
                          <Check className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Example Hint */}
      {exampleText && (
        <p className="text-xs sm:text-sm text-[var(--text-muted)] italic">
          {exampleText}
        </p>
      )}
    </div>
  );
}
