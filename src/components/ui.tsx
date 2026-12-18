import { cva, type VariantProps } from "class-variance-authority";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "../lib/cn";
import { statusClass } from "../lib/format";

const buttonStyles = cva(
  "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[6px] px-3.5 text-sm font-medium transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100",
  {
    variants: {
      variant: {
        primary: "bg-brand text-white shadow-[0_1px_2px_oklch(0_0_0/0.14)] hover:bg-brand-strong active:bg-brand-strong",
        secondary: "elevation-control bg-card text-ink hover:bg-brand-soft",
        danger: "bg-status-danger text-white shadow-[0_1px_2px_oklch(0_0_0/0.14)] hover:opacity-90",
        ghost: "text-ink hover:bg-canvas",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

export function Button({
  className,
  variant,
  static: isStatic,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonStyles> & { static?: boolean }) {
  return <button className={cn(buttonStyles({ variant }), !isStatic && "active:scale-[0.96]", className)} {...props} />;
}

export function SwapIcon({
  active,
  idleIcon,
  activeIcon,
  className,
}: {
  active: boolean;
  idleIcon: ReactNode;
  activeIcon: ReactNode;
  className?: string;
}) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <span className={cn("relative inline-grid h-4 w-4 shrink-0 place-items-center", className)} aria-hidden="true">
      <span
        data-shown={String(!active)}
        className={cn("icon-swap-layer col-start-1 row-start-1 grid place-items-center", !mounted.current && "duration-0!")}
      >
        {idleIcon}
      </span>
      <span
        data-shown={String(active)}
        className={cn("icon-swap-layer col-start-1 row-start-1 grid place-items-center", !mounted.current && "duration-0!")}
      >
        {activeIcon}
      </span>
    </span>
  );
}

export function RevealPanel({
  open,
  children,
  className,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
  }, []);

  return (
    <div
      className={cn("reveal-grid", className)}
      data-open={String(open)}
      data-instant={String(!mounted.current)}
      aria-hidden={!open}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

export const controlClass =
  "h-11 w-full rounded-md border border-line bg-card px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 ease-out outline-none placeholder:text-muted hover:border-brand-mid focus:border-brand focus:ring-2 focus:ring-brand/25 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted";

export const linkClass = "font-medium text-brand-deep underline-offset-4 hover:underline";

export const surfaceClass = "rounded-lg border border-line bg-card p-4";

export function Field({ label, error, hint, required, children }: { label: string; error?: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-ink">
        {label}
        {required ? <span className="ml-0.5 text-status-danger" aria-hidden="true">*</span> : null}
      </span>
      {children}
      <span className={cn("min-h-4 text-xs", error ? "text-status-danger" : "text-muted")}>{error || hint || ""}</span>
    </div>
  );
}

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, className)} {...props} />;
}

export function SelectInput({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(controlClass, className)} {...props} />;
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClass, "h-auto min-h-24 py-2", className)} {...props} />;
}

const COUNTRY_CODES = [
  { code: "+966", label: "SA +966" },
  { code: "+971", label: "AE +971" },
  { code: "+965", label: "KW +965" },
  { code: "+973", label: "BH +973" },
  { code: "+974", label: "QA +974" },
  { code: "+968", label: "OM +968" },
  { code: "+20", label: "EG +20" },
  { code: "+91", label: "IN +91" },
  { code: "+92", label: "PK +92" },
  { code: "+63", label: "PH +63" },
  { code: "+880", label: "BD +880" },
  { code: "+977", label: "NP +977" },
  { code: "+44", label: "GB +44" },
  { code: "+1", label: "US +1" },
];

const SORTED_COUNTRY_CODES = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);

function splitPhone(value: string, fallbackCode: string): { code: string; local: string } {
  const trimmed = value.trim();
  if (!trimmed) return { code: fallbackCode, local: "" };
  const compact = trimmed.startsWith("00") ? `+${trimmed.slice(2)}` : trimmed;
  if (compact.startsWith("+")) {
    const match = SORTED_COUNTRY_CODES.find((item) => compact.startsWith(item.code));
    if (match) {
      return { code: match.code, local: compact.slice(match.code.length).trimStart() };
    }
  }
  if (compact.startsWith("05")) {
    return { code: "+966", local: compact.slice(1) };
  }
  return { code: fallbackCode, local: trimmed };
}

export function PhoneInput({
  value,
  onChange,
  className,
  placeholder,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
}) {
  const [selectedCode, setSelectedCode] = useState("+966");
  const { code, local } = splitPhone(value, selectedCode);

  function handleCodeChange(nextCode: string) {
    setSelectedCode(nextCode);
    const digits = local.replace(/[^\d]/g, "");
    if (digits) onChange(`${nextCode}${digits}`);
  }

  function handleLocalChange(nextLocal: string) {
    const cleaned = nextLocal.replace(/[^\d\s-]/g, "");
    const digits = cleaned.replace(/[^\d]/g, "");
    if (!digits) {
      onChange("");
      return;
    }
    const normalized = code === "+966" && digits.startsWith("0") && digits.length > 1 ? digits.slice(1) : digits;
    onChange(`${code}${normalized}`);
  }

  return (
    <div className="flex min-w-0 gap-2">
      <select
        aria-label="Country code"
        value={code}
        onChange={(event) => handleCodeChange(event.target.value)}
        className="h-11 w-[94px] shrink-0 rounded-md border border-line bg-card px-2 text-sm text-ink transition-[border-color,box-shadow] duration-150 ease-out outline-none hover:border-brand-mid focus:border-brand focus:ring-2 focus:ring-brand/25 sm:w-[108px] sm:px-2.5"
      >
        {COUNTRY_CODES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
      <input
        {...props}
        type="tel"
        inputMode="tel"
        value={local}
        placeholder={placeholder ?? (code === "+966" ? "5X XXX XXXX" : "Mobile number")}
        onChange={(event) => handleLocalChange(event.target.value)}
        className={cn(controlClass, "min-w-0 flex-1", className)}
      />
    </div>
  );
}

export function Badge({ code, label }: { code?: string; label: string }) {
  return <span className={cn("inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium", statusClass(code))}>{label}</span>;
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col items-start justify-between gap-3 border-b border-line pb-4 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="min-w-0">
        <h1 className="font-display text-[1.45rem] leading-tight font-semibold tracking-tight text-balance text-ink sm:text-[1.75rem] lg:text-[1.85rem]">{title}</h1>
        {description ? <p className="mt-1 max-w-[68ch] text-sm leading-6 text-muted">{description}</p> : null}
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{children}</div>
    </div>
  );
}

export function Tabs({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ id: string; label: string }>;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={label}>
      {options.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={cn(
              "h-9 shrink-0 cursor-pointer rounded-[6px] px-3 text-sm font-medium transition-[transform,background-color,color,box-shadow] duration-150 ease-out active:scale-[0.96]",
              selected
                ? "bg-brand text-white shadow-[0_1px_2px_oklch(0_0_0/0.14)]"
                : "elevation-control bg-card text-ink hover:bg-brand-soft",
            )}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-[10px] border border-line bg-card", className)}>{children}</section>;
}

export function StateMessage({ children }: { children: string }) {
  return <p className="rounded-lg border border-line bg-card px-4 py-10 text-center text-sm text-muted">{children}</p>;
}

export function EmptyState({ icon, title, detail, action }: { icon?: ReactNode; title: string; detail?: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-card px-4 py-10 text-center sm:px-6 sm:py-14">
      {icon ? (
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-lg bg-brand-soft text-brand">
          {icon}
        </div>
      ) : null}
      <p className="text-base font-semibold text-brand-deep">{title}</p>
      {detail ? <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-muted">{detail}</p> : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title, detail, onRetry }: { title: string; detail?: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg border border-line bg-card px-6 py-10 text-center" role="alert">
      <p className="text-sm font-semibold text-ink">{title}</p>
      {detail ? <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted">{detail}</p> : null}
      {onRetry ? (
        <Button className="mt-4" variant="secondary" type="button" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-md", className)} aria-hidden="true" />;
}

export function DataTable({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-line bg-card px-4 py-10 text-center text-sm text-muted">No records.</div>
    );
  }

  return (
    <div className="max-w-full overflow-hidden rounded-lg border border-line bg-card">
      <div className="hidden overflow-x-auto overscroll-x-contain md:block">
        <table className="w-full min-w-[640px] border-collapse text-left text-[13px] tabular-nums">
          <thead className="border-b border-line bg-canvas/75 text-xs font-medium text-muted">
            <tr>
              {columns.map((column) => (
                <th key={column} className="whitespace-nowrap px-3 py-2.5 font-medium lg:px-4">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={index} className="border-t border-line transition-colors duration-150 ease-out hover:bg-brand-soft/45">
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-3 py-2.5 align-middle text-ink lg:px-4 lg:py-3">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="divide-y divide-line md:hidden">
        {rows.map((row, index) => (
          <div key={index} className="space-y-2 px-3.5 py-3 sm:px-4">
            {columns.map((column, cellIndex) => (
              <div key={column} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-0.5 text-sm">
                <span className="shrink-0 text-xs font-medium text-muted">{column}</span>
                <span className="min-w-0 break-words text-right text-ink">{row[cellIndex]}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
