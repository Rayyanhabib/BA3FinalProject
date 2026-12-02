"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "../icons";

export type SuggestionType = "food" | "category" | "store";
export interface SearchSuggestion {
  id: string;
  type: SuggestionType;
  label: string;
  /** Small grey text on the right (for example a store name or "3 near you"). */
  hint?: string;
}

const GROUPS: { type: SuggestionType; title: string; icon: "utensils" | "grid" | "store" }[] = [
  { type: "food", title: "Food", icon: "utensils" },
  { type: "category", title: "Categories", icon: "grid" },
  { type: "store", title: "Stores", icon: "store" },
];
const MAX_ROWS = 8;

/**
 * Accessible search combobox with a grouped suggestion list (Food, Categories, Stores, up to 8 rows).
 * Arrow keys move, Enter chooses (or submits the text when no row is active), Escape closes, a click outside closes.
 * It is controlled: the page owns `value` and the filtered `suggestions`.
 */
export function SearchCombobox({
  value,
  onChange,
  onSubmit,
  onSelect,
  suggestions,
  placeholder = "Search",
  ariaLabel = "Search",
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onSelect: (suggestion: SearchSuggestion) => void;
  suggestions: SearchSuggestion[];
  placeholder?: string;
  ariaLabel?: string;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  // Group by type in a fixed order and cap the total rows.
  // Debounce suggestion rendering (~150 ms) and cache the grouped result per query + suggestion set.
  const cache = useRef(new Map<string, SearchSuggestion[]>());
  const sig = suggestions.map((x) => x.id).join("|");
  const [shownSuggestions, setShownSuggestions] = useState(suggestions);
  useEffect(() => {
    const key = `${value.trim().toLowerCase()}::${sig}`;
    const hit = cache.current.get(key);
    if (hit) {
      setShownSuggestions(hit);
      return;
    }
    const t = window.setTimeout(() => {
      if (cache.current.size > 40) cache.current.clear();
      cache.current.set(key, suggestions);
      setShownSuggestions(suggestions);
    }, 150);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, sig]);

  const { groups, flat } = useMemo(() => {
    let left = MAX_ROWS;
    const out: { type: SuggestionType; title: string; icon: (typeof GROUPS)[number]["icon"]; items: SearchSuggestion[] }[] = [];
    for (const g of GROUPS) {
      const items = shownSuggestions.filter((s) => s.type === g.type).slice(0, left);
      left -= items.length;
      if (items.length) out.push({ ...g, items });
    }
    return { groups: out, flat: out.flatMap((g) => g.items) };
  }, [shownSuggestions]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const showList = open && (flat.length > 0 || value.trim().length > 0);
  const optionId = (i: number) => `${uid}-opt-${i}`;

  function choose(s: SearchSuggestion) {
    setOpen(false);
    setActive(-1);
    onSelect(s);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else if (flat.length) setActive((i) => (i + 1) % flat.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      else if (flat.length) setActive((i) => (i <= 0 ? flat.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (showList && active >= 0 && flat[active]) choose(flat[active]);
      else {
        setOpen(false);
        onSubmit(value.trim());
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        setActive(-1);
      }
    }
  }

  let index = -1;
  return (
    <div className="combo" ref={rootRef}>
      <div className="combo-field">
        <Icon name="search" size={18} />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {value && (
          <button
            type="button"
            className="combo-clear"
            aria-label="Clear search"
            onClick={() => {
              onChange("");
              setActive(-1);
              inputRef.current?.focus();
            }}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>
      {showList && (
        <div className="combo-list" id={listId} role="listbox" aria-label={`${ariaLabel} suggestions`} onMouseDown={(e) => e.preventDefault()}>
          {flat.length === 0 ? (
            <p className="combo-empty">No matches</p>
          ) : (
            groups.map((g) => (
              <div key={g.type} role="group" aria-label={g.title}>
                <p className="combo-group-title" aria-hidden="true">
                  {g.title}
                </p>
                {g.items.map((s) => {
                  index += 1;
                  const i = index;
                  return (
                    <div
                      key={s.id}
                      id={optionId(i)}
                      role="option"
                      aria-selected={i === active}
                      className={`combo-option${i === active ? " is-active" : ""}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => choose(s)}
                    >
                      <Icon name={g.icon} size={16} />
                      <span className="combo-label">{s.label}</span>
                      {s.hint && <span className="combo-hint">{s.hint}</span>}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
