import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "../lib/cn";

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type PickerView = "days" | "months" | "years";

function parseKey(value: string): Date | null {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

function toKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function toDisplay(value: string): string {
  const date = parseKey(value);
  if (!date) return "";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}

function parseUserInput(raw: string): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Support pasted ISO YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return parseKey(trimmed);
  }
  // Support DD/MM/YYYY or DD-MM-YYYY
  const match = trimmed.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < 1900 || year > 2100) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

function formatMaskedDigits(raw: string, prev: string): string {
  // Allow ISO paste directly
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    const parsed = parseKey(raw.trim());
    return parsed ? toDisplay(toKey(parsed)) : raw;
  }
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  const deleting = raw.length < prev.length;
  if (digits.length <= 2) {
    return !deleting && digits.length === 2 ? `${digits}/` : digits;
  }
  if (digits.length <= 4) {
    const base = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return !deleting && digits.length === 4 ? `${base}/` : base;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function shiftMonth(year: number, month: number, delta: number): Date {
  return new Date(year, month + delta, 1);
}

function addYearsFromToday(yearsToAdd: number): Date {
  const now = new Date();
  return new Date(now.getFullYear() + yearsToAdd, now.getMonth(), now.getDate());
}

export function DateField({
  value,
  onChange,
  invalid,
  disabled,
  required,
}: {
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
}) {
  const panelId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const selected = parseKey(value);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PickerView>("days");
  const [text, setText] = useState(() => toDisplay(value));
  const [cursor, setCursor] = useState(() => selected ?? new Date());
  const [place, setPlace] = useState({ top: 0, left: 0, width: 312 });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayKey = toKey(new Date());
  const yearGridStart = Math.floor(year / 12) * 12;

  useEffect(() => {
    setText(toDisplay(value));
  }, [value]);

  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const lead = first.getDay();
    const count = new Date(year, month + 1, 0).getDate();
    const items: Date[] = [];
    for (let index = 0; index < lead; index += 1) items.push(new Date(year, month, index - lead + 1));
    for (let day = 1; day <= count; day += 1) items.push(new Date(year, month, day));
    while (items.length % 7 !== 0) items.push(new Date(year, month + 1, items.length - lead - count + 1));
    return items;
  }, [year, month]);

  const yearGrid = useMemo(
    () => Array.from({ length: 12 }, (_, i) => yearGridStart + i),
    [yearGridStart],
  );

  function positionPanel() {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(312, window.innerWidth - 16);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const measuredHeight = panelRef.current?.offsetHeight || 348;
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openAbove = spaceBelow < measuredHeight && spaceAbove > spaceBelow;
    const top = openAbove ? Math.max(8, rect.top - measuredHeight - 6) : rect.bottom + 6;
    setPlace({ top, left, width });
  }

  function openPanel() {
    if (disabled) return;
    setCursor(selected ?? new Date());
    setView("days");
    setOpen(true);
  }

  useLayoutEffect(() => {
    if (!open) return;
    positionPanel();
  }, [open, view, year, month]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || wrapperRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.focus();
      }
    }
    function onReposition() {
      positionPanel();
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open]);

  function choose(date: Date) {
    const key = toKey(date);
    onChange(key);
    setText(toDisplay(key));
    setCursor(new Date(date.getFullYear(), date.getMonth(), 1));
    setOpen(false);
    inputRef.current?.focus();
  }

  function handleClear() {
    onChange("");
    setText("");
    setOpen(false);
    inputRef.current?.focus();
  }

  function handleTextChange(raw: string) {
    const formatted = formatMaskedDigits(raw, text);
    setText(formatted);
    if (!formatted.trim()) {
      onChange("");
      return;
    }
    const parsed = parseUserInput(formatted);
    if (parsed) {
      onChange(toKey(parsed));
      setCursor(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
    }
  }

  function handleBlur() {
    if (!text.trim()) {
      if (value) onChange("");
      return;
    }
    const parsed = parseUserInput(text);
    if (parsed) {
      const key = toKey(parsed);
      onChange(key);
      setText(toDisplay(key));
    } else {
      setText(toDisplay(value));
    }
  }

  function moveDay(date: Date, delta: number) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta);
    setCursor(new Date(next.getFullYear(), next.getMonth(), 1));
    window.requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLButtonElement>(`[data-date="${toKey(next)}"]`)?.focus();
    });
  }

  return (
    <div ref={wrapperRef} className="relative">
      <div
        className={cn(
          "flex h-10 w-full items-center gap-1 rounded-md border bg-card px-3 text-sm transition duration-150 ease-out",
          invalid ? "border-status-danger" : "border-line hover:border-brand-mid",
          open && "border-brand ring-2 ring-brand/25",
          disabled && "cursor-not-allowed bg-canvas text-muted opacity-70",
        )}
      >
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          disabled={disabled}
          required={required}
          value={text}
          placeholder="DD/MM/YYYY"
          aria-label="Date (DD/MM/YYYY)"
          aria-controls={panelId}
          aria-expanded={open}
          onChange={(event) => handleTextChange(event.target.value)}
          onBlur={handleBlur}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && !open) {
              event.preventDefault();
              openPanel();
            }
          }}
          className="min-w-0 flex-1 bg-transparent text-sm text-ink tabular-nums outline-none placeholder:text-muted disabled:cursor-not-allowed"
        />
        {value && !disabled ? (
          <button
            type="button"
            aria-label="Clear date"
            onClick={handleClear}
            className="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded text-muted transition-colors hover:bg-canvas hover:text-ink"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          disabled={disabled}
          aria-label="Toggle calendar"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => (open ? setOpen(false) : openPanel())}
          className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded text-muted transition-colors hover:bg-brand-soft hover:text-brand disabled:cursor-not-allowed"
        >
          <Calendar className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label="Choose date"
          style={{ top: place.top, left: place.left, width: place.width }}
          className="fixed z-50 rounded-lg border border-line bg-card p-3 shadow-lg motion-safe:animate-[rise_150ms_ease-out]"
        >
          {/* Calendar Header */}
          <div className="mb-2.5 flex items-center justify-between gap-1">
            <button
              type="button"
              className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-md text-ink transition-colors hover:bg-canvas"
              aria-label={view === "days" ? "Previous month" : view === "months" ? "Previous year" : "Previous 12 years"}
              onClick={() => {
                if (view === "days") setCursor(shiftMonth(year, month, -1));
                else if (view === "months") setCursor(new Date(year - 1, month, 1));
                else setCursor(new Date(year - 12, month, 1));
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1">
              {view === "years" ? (
                <span className="px-2 text-sm font-semibold text-ink tabular-nums">
                  {yearGridStart} - {yearGridStart + 11}
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setView(view === "months" ? "days" : "months")}
                    className={cn(
                      "h-8 cursor-pointer rounded-md px-2.5 text-sm font-semibold transition-colors",
                      view === "months" ? "bg-brand-soft text-brand" : "text-ink hover:bg-canvas",
                    )}
                  >
                    {months[month]}
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("years")}
                    className="h-8 cursor-pointer rounded-md px-2 text-sm font-semibold text-ink tabular-nums transition-colors hover:bg-canvas"
                  >
                    {year}
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-md text-ink transition-colors hover:bg-canvas"
              aria-label={view === "days" ? "Next month" : view === "months" ? "Next year" : "Next 12 years"}
              onClick={() => {
                if (view === "days") setCursor(shiftMonth(year, month, 1));
                else if (view === "months") setCursor(new Date(year + 1, month, 1));
                else setCursor(new Date(year + 12, month, 1));
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Days View */}
          {view === "days" ? (
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {weekdays.map((day) => (
                <span key={day} className="py-1 text-[11px] font-semibold tracking-wide text-muted uppercase">
                  {day}
                </span>
              ))}
              {cells.map((date) => {
                const key = toKey(date);
                const inMonth = date.getMonth() === month;
                const active = key === value;
                const today = key === todayKey;
                return (
                  <button
                    key={key}
                    type="button"
                    data-date={key}
                    aria-pressed={active}
                    aria-current={today ? "date" : undefined}
                    className={cn(
                      "h-8 cursor-pointer rounded-md text-sm tabular-nums transition-colors duration-150",
                      active
                        ? "bg-brand font-semibold text-white"
                        : inMonth
                          ? "text-ink hover:bg-brand-soft hover:text-brand"
                          : "text-muted/45 hover:bg-canvas hover:text-muted",
                      !active && today && "font-semibold ring-1 ring-brand ring-inset",
                    )}
                    onClick={() => choose(date)}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowLeft") moveDay(date, -1);
                      if (event.key === "ArrowRight") moveDay(date, 1);
                      if (event.key === "ArrowUp") moveDay(date, -7);
                      if (event.key === "ArrowDown") moveDay(date, 7);
                      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) event.preventDefault();
                    }}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Months Grid View */}
          {view === "months" ? (
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {shortMonths.map((label, index) => {
                const isCurrent = index === month;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setCursor(new Date(year, index, 1));
                      setView("days");
                    }}
                    className={cn(
                      "h-9 cursor-pointer rounded-md text-sm font-medium transition-colors",
                      isCurrent ? "bg-brand text-white" : "text-ink hover:bg-brand-soft hover:text-brand",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Years Grid View */}
          {view === "years" ? (
            <div className="grid grid-cols-3 gap-1.5 py-1">
              {yearGrid.map((item) => {
                const isCurrent = item === year;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setCursor(new Date(item, month, 1));
                      setView("months");
                    }}
                    className={cn(
                      "h-9 cursor-pointer rounded-md text-sm font-medium tabular-nums transition-colors",
                      isCurrent ? "bg-brand text-white" : "text-ink hover:bg-brand-soft hover:text-brand",
                    )}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* Quick Presets & Clear Footer */}
          <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-line pt-2.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="h-7 cursor-pointer rounded-md bg-canvas px-2 text-xs font-medium text-ink transition-colors hover:bg-brand-soft hover:text-brand"
                onClick={() => choose(new Date())}
              >
                Today
              </button>
              <button
                type="button"
                className="h-7 cursor-pointer rounded-md bg-canvas px-2 text-xs font-medium text-ink transition-colors hover:bg-brand-soft hover:text-brand"
                onClick={() => choose(addYearsFromToday(1))}
              >
                +1 yr
              </button>
              <button
                type="button"
                className="h-7 cursor-pointer rounded-md bg-canvas px-2 text-xs font-medium text-ink transition-colors hover:bg-brand-soft hover:text-brand"
                onClick={() => choose(addYearsFromToday(2))}
              >
                +2 yrs
              </button>
            </div>
            <button
              type="button"
              className="h-7 cursor-pointer rounded-md px-2 text-xs font-medium text-muted transition-colors hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!value}
              onClick={handleClear}
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
