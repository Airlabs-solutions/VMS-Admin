import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../lib/cn";
import { controlClass } from "./ui";

export type SelectGroup = {
  label: string;
  options: string[];
};

type SearchableSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options?: string[];
  groups?: SelectGroup[];
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  required?: boolean;
  allowCustom?: boolean;
  customLabel?: (query: string) => string;
};

export function SearchableSelect({
  value,
  onChange,
  options,
  groups,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  disabled = false,
  required = false,
  allowCustom = true,
  customLabel = (q) => `Use "${q}"`,
}: SearchableSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [query, setQuery] = useState("");

  const normalizedGroups: SelectGroup[] = useMemo(() => {
    if (groups && groups.length > 0) return groups;
    return [{ label: "", options: options ?? [] }];
  }, [groups, options]);

  const filteredGroups = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return normalizedGroups;
    return normalizedGroups
      .map((group) => ({
        label: group.label,
        options: group.options.filter((opt) => opt.toLowerCase().includes(term)),
      }))
      .filter((group) => group.options.length > 0);
  }, [normalizedGroups, query]);

  const flatFiltered = useMemo(
    () => filteredGroups.flatMap((group) => group.options),
    [filteredGroups],
  );

  const exactMatch = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return true;
    return normalizedGroups.some((group) =>
      group.options.some((opt) => opt.toLowerCase() === term),
    );
  }, [normalizedGroups, query]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < 280 && spaceAbove > spaceBelow);
    }
    requestAnimationFrame(() => searchInputRef.current?.focus());
  }, [open]);

  function selectValue(next: string) {
    onChange(next);
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={containerRef} className="relative">
      {required ? (
        <input
          tabIndex={-1}
          aria-hidden="true"
          value={value}
          onChange={() => undefined}
          required
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
      ) : null}

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={cn(
          controlClass,
          "flex items-center justify-between gap-2 text-left",
          open && "border-brand ring-2 ring-brand/30",
        )}
      >
        <span className={cn("truncate", !value && "text-muted")}>
          {value || placeholder}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-muted">
          {value && !disabled ? (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear selection"
              onClick={(event) => {
                event.stopPropagation();
                onChange("");
                setQuery("");
              }}
              className="rounded p-0.5 hover:bg-canvas hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          ) : null}
          <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
        </span>
      </button>

      {open ? (
        <div
          className={cn(
            "absolute left-0 right-0 z-50 overflow-hidden rounded-md border border-line bg-card shadow-lg",
            openUpward ? "bottom-full mb-1" : "top-full mt-1",
          )}
        >
          <div className="flex items-center gap-2 border-b border-line bg-canvas px-2.5 py-2">
            <Search className="h-4 w-4 shrink-0 text-muted" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (flatFiltered.length > 0) {
                    selectValue(flatFiltered[0]);
                  } else if (allowCustom && query.trim()) {
                    selectValue(query.trim());
                  }
                }
              }}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="text-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div role="listbox" className="max-h-60 overflow-y-auto py-1">
            {filteredGroups.map((group) => (
              <div key={group.label || "__default__"}>
                {group.label ? (
                  <div className="sticky top-0 bg-canvas/95 px-3 py-1.5 text-xs font-semibold text-muted backdrop-blur-xs">
                    {group.label}
                  </div>
                ) : null}
                {group.options.map((option) => {
                  const selected = option.toLowerCase() === value.trim().toLowerCase();
                  return (
                    <button
                      key={`${group.label}-${option}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => selectValue(option)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors",
                        selected
                          ? "bg-brand-soft font-medium text-brand-deep"
                          : "text-ink hover:bg-canvas",
                      )}
                    >
                      <span className="truncate">{option}</span>
                      {selected ? <Check className="h-4 w-4 shrink-0 text-brand-deep" /> : null}
                    </button>
                  );
                })}
              </div>
            ))}

            {allowCustom && query.trim() && !exactMatch ? (
              <button
                type="button"
                onClick={() => selectValue(query.trim())}
                className="flex w-full items-center gap-2 border-t border-line px-3 py-2 text-left text-sm font-medium text-brand-deep hover:bg-brand-soft"
              >
                {customLabel(query.trim())}
              </button>
            ) : null}

            {filteredGroups.length === 0 && (!allowCustom || !query.trim()) ? (
              <p className="px-3 py-4 text-center text-sm text-muted">No matching options</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
