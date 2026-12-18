import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CarFront,
  CircleDollarSign,
  ClipboardList,
  Fuel,
  IdCard,
  Shield,
  Users,
  Wrench,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ColumnChart, ProportionalBar, type ChartItem } from "../components/Charts";
import { Badge, EmptyState, ErrorState, Skeleton } from "../components/ui";
import { ApiError, api } from "../lib/api";
import { cn } from "../lib/cn";
import { formatDate, formatSar } from "../lib/format";
import type { ListResponse, Money, SessionUser, Status } from "../types";

type Summary = {
  totalVehicles: number;
  active: number;
  inMaintenance: number;
  assigned: number;
  unassigned: number;
  drivers?: number;
  monthlyExpiries?: { insurance: number; istimara: number; license: number; iqama: number; total: number };
};
type Attention = { kind: string; title: string; dueDate: string | null; status: Status; vehicleId: string };
type Costs = { total: Money; categories: Record<string, Money> };
type Unpaid = {
  emis: Array<{ id: string; vehicleId: string; dueDate: string | null; amount: Money }>;
  violations: Array<{ id: string; vehicleId: string; date: string | null; amount: Money; number: string }>;
};
type Alert = { id: string; message: string; status: Status; dueDate: string | null; createdAt: string | null };
type Activity = { id: string; action: string; collectionName: string; at: string | null };

const FLEET_LIMIT = 500;

const costLabels: Record<string, string> = {
  maintenance: "Maint.",
  fuel: "Fuel",
  emi: "EMI",
  insurance: "Insurance",
  fines: "Fines",
  other: "Other",
};

const costNames: Record<string, string> = {
  maintenance: "Maintenance",
  fuel: "Fuel",
  emi: "EMI",
  insurance: "Insurance",
  fines: "Saher fines",
  other: "Other expenses",
};

const costPalette = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "var(--color-chart-6)",
];

const recordLabels: Record<string, string> = {
  vehicles: "Vehicle",
  drivers: "Driver",
  assignments: "Assignment",
  handovers: "Handover",
  insurancepolicies: "Insurance",
  istimaras: "Istimara",
  maintenanceschedules: "Maintenance",
  maintenancelogs: "Maintenance log",
  fuellogs: "Fuel",
  violations: "Violation",
  trips: "Trip",
  expenses: "Expense",
  emiplans: "EMI",
  emiinstallments: "EMI installment",
  directmessages: "Message",
  fileassets: "Document",
  users: "User",
  alertrules: "Alert rule",
  alerts: "Alert",
};

const actionLabels: Record<string, string> = {
  create: "Added",
  update: "Updated",
  delete: "Removed",
};

const statusRank: Record<string, number> = {
  expired: 0,
  overdue: 1,
  expiring_soon: 2,
  due_soon: 3,
};

const quickLinks = [
  { to: "/vehicles", label: "Vehicles", icon: CarFront },
  { to: "/drivers", label: "Drivers", icon: Users },
  { to: "/fuel", label: "Fuel", icon: Fuel },
  { to: "/emi", label: "EMI", icon: CircleDollarSign },
  { to: "/alerts", label: "Alerts", icon: Bell },
];

function formatWhen(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Riyadh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function compactHalalas(halalas: number) {
  const sar = Math.abs(halalas) / 100;
  const sign = halalas < 0 ? "-" : "";
  if (sar >= 1_000_000) return `${sign}${(sar / 1_000_000).toFixed(1)}m`;
  if (sar >= 1_000) return `${sign}${Math.round(sar / 1_000)}k`;
  return `${sign}${Math.round(sar).toLocaleString("en-US")}`;
}

function sumHalalas(rows: Array<{ amount: Money }>) {
  return rows.reduce((sum, row) => sum + (row.amount?.halalas ?? 0), 0);
}

function attentionIcon(kind: string) {
  if (kind === "Insurance") return Shield;
  if (kind === "Maintenance") return Wrench;
  if (kind === "License" || kind === "Iqama") return IdCard;
  return Bell;
}

function briefingFor(input: { urgent: number; expiring: number; maintenance: number; unpaid: number; openAlerts: number }) {
  if (input.urgent > 0) {
    return {
      tone: "danger" as const,
      text: `${input.urgent} items are overdue or expired. Review them before they ground a vehicle.`,
      action: "Review alerts",
      href: "/alerts",
    };
  }
  if (input.expiring > 0) {
    return {
      tone: "warn" as const,
      text: `${input.expiring} compliance documents expire this month across insurance, istimara, licenses, and iqama.`,
      action: "Check renewals",
      href: "/insurance",
    };
  }
  if (input.maintenance > 0) {
    return {
      tone: "neutral" as const,
      text: `${input.maintenance} vehicles are currently in the workshop. Confirm service completion dates.`,
      action: "Open vehicles",
      href: "/vehicles",
    };
  }
  if (input.unpaid > 0) {
    return {
      tone: "warn" as const,
      text: `${input.unpaid} unpaid EMI installments or Saher violations are open.`,
      action: "Review EMI",
      href: "/emi",
    };
  }
  if (input.openAlerts > 0) {
    return {
      tone: "neutral" as const,
      text: `${input.openAlerts} open alerts are waiting for acknowledgement.`,
      action: "Open alerts",
      href: "/alerts",
    };
  }
  return {
    tone: "ok" as const,
    text: "Compliance documents, payments, and scheduled services are current.",
    action: "View alerts",
    href: "/alerts",
  };
}

function SectionHeading({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
      <div className="min-w-0">
        <h2 className="font-display text-lg font-semibold tracking-tight text-ink">{title}</h2>
        {detail ? <p className="mt-0.5 text-xs text-muted">{detail}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <Skeleton className="h-52 w-full rounded-lg" />
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <Skeleton className="h-80 w-full rounded-lg" />
          <Skeleton className="h-52 w-full rounded-lg" />
        </div>
        <div className="space-y-6 xl:col-span-5">
          <Skeleton className="h-96 w-full rounded-lg" />
          <Skeleton className="h-56 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const [view, setView] = useState<"fleet" | "costs">("fleet");
  const summary = useQuery({ queryKey: ["summary"], queryFn: () => api<{ data: Summary }>("/dashboard/summary") });
  const attention = useQuery({ queryKey: ["attention"], queryFn: () => api<{ data: Attention[] }>("/dashboard/attention") });
  const costs = useQuery({ queryKey: ["costs"], queryFn: () => api<{ data: Costs }>("/dashboard/costs") });
  const unpaid = useQuery({ queryKey: ["unpaid"], queryFn: () => api<{ data: Unpaid }>("/dashboard/unpaid") });
  const alerts = useQuery({ queryKey: ["alerts", "dashboard"], queryFn: () => api<ListResponse<Alert>>("/alerts?limit=20") });
  const activity = useQuery({ queryKey: ["audit", "dashboard"], queryFn: () => api<ListResponse<Activity>>("/audit?limit=6") });
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ data: SessionUser }>("/auth/me") });

  const cards = summary.data?.data;
  const openAlerts = (alerts.data?.data ?? []).filter((alert) => alert.status.code === "open");
  const dueItems = useMemo(() => {
    return [...(attention.data?.data ?? [])].sort((a, b) => (statusRank[a.status.code] ?? 9) - (statusRank[b.status.code] ?? 9));
  }, [attention.data]);

  const urgent = dueItems.filter((item) => item.status.code === "expired" || item.status.code === "overdue").length;
  const unpaidEmis = unpaid.data?.data.emis ?? [];
  const unpaidViolations = unpaid.data?.data.violations ?? [];
  const unpaidHalalas = sumHalalas([...unpaidEmis, ...unpaidViolations]);
  const unpaidCount = unpaidEmis.length + unpaidViolations.length;
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "Asia/Riyadh" }).format(new Date());
  const companyName = me.data?.data.companyName || "Fleet operations";

  const fleetItems: ChartItem[] = [
    { label: "Active", value: cards?.active ?? 0, color: "var(--color-chart-1)" },
    { label: "Assigned", value: cards?.assigned ?? 0, color: "var(--color-chart-2)" },
    { label: "Workshop", value: cards?.inMaintenance ?? 0, color: "var(--color-chart-3)" },
    { label: "Unassigned", value: cards?.unassigned ?? 0, color: "var(--color-chart-4)" },
    { label: "Expiring", value: cards?.monthlyExpiries?.total ?? 0, color: "var(--color-chart-5)" },
    { label: "Alerts", value: openAlerts.length, color: "var(--color-chart-6)" },
  ];

  const costItems: Array<ChartItem & { name: string }> = Object.entries(costs.data?.data.categories ?? {}).map(([key, value], index) => ({
    label: costLabels[key] ?? key,
    name: costNames[key] ?? key,
    value: value.halalas,
    color: costPalette[index % costPalette.length],
  }));
  const costTotal = costItems.reduce((sum, item) => sum + item.value, 0);
  const costShown = costItems.filter((item) => item.value > 0).sort((a, b) => b.value - a.value);

  const briefing = briefingFor({
    urgent,
    expiring: cards?.monthlyExpiries?.total ?? 0,
    maintenance: cards?.inMaintenance ?? 0,
    unpaid: unpaidCount,
    openAlerts: openAlerts.length,
  });

  const readinessRows = cards
    ? [
        {
          label: "Active in service",
          current: cards.active,
          total: cards.totalVehicles,
          color: "var(--color-chart-1)",
          detail: cards.totalVehicles - cards.active === 0 ? "All registered vehicles are active" : `${cards.totalVehicles - cards.active} inactive or in maintenance`,
        },
        {
          label: "Assigned to a driver",
          current: cards.assigned,
          total: cards.totalVehicles,
          color: "var(--color-chart-2)",
          detail: cards.unassigned === 0 ? "Every vehicle has an assigned driver" : `${cards.unassigned} waiting for driver assignment`,
        },
        {
          label: "Available outside workshop",
          current: Math.max(0, cards.totalVehicles - cards.inMaintenance),
          total: cards.totalVehicles,
          color: "var(--color-chart-3)",
          detail: cards.inMaintenance === 0 ? "No vehicles in maintenance" : `${cards.inMaintenance} currently in maintenance`,
        },
      ]
    : [];

  const activeShare = !cards || cards.totalVehicles === 0 ? 0 : Math.round((cards.active / cards.totalVehicles) * 100);
  const fleetLimit = me.data?.data.limits?.vehicles ?? FLEET_LIMIT;
  const capacity = !cards ? 0 : Math.min(100, Math.round((cards.totalVehicles / Math.max(1, fleetLimit)) * 100));
  const inactiveOther = cards ? Math.max(0, cards.totalVehicles - cards.active - cards.inMaintenance) : 0;

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Fleet Management Dashboard</h1>

      {summary.isLoading ? <DashboardSkeleton /> : null}
      {summary.isError ? (
        <ErrorState
          title="Could not load fleet dashboard."
          detail={summary.error instanceof ApiError ? summary.error.message : "The fleet summary did not come back. Try again in a moment."}
          onRetry={() => void summary.refetch()}
        />
      ) : null}

      {cards ? (
        <>
          {/* Focal Command Surface: Split Architectural Dispatch Header */}
          <section className="overflow-hidden rounded-lg border border-line bg-card">
            <div className="flex flex-col lg:flex-row">
              {/* Left Steel Hull Anchor */}
              <div className="flex flex-col justify-between bg-sidebar p-4 text-white sm:p-5 lg:w-[300px] lg:shrink-0 xl:w-[340px] xl:p-6">
                <div>
                  <p className="text-xs font-medium text-sidebar-muted">{companyName}</p>
                  <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p className="font-display text-4xl leading-none font-semibold tracking-tight tabular-nums sm:text-5xl">
                      {cards.totalVehicles.toLocaleString("en-US")}
                    </p>
                    <span className="text-sm text-sidebar-muted">registered vehicles</span>
                  </div>

                  <div className="mt-5">
                    <div className="mb-1.5 flex items-center justify-between text-xs text-sidebar-muted tabular-nums">
                      <span>Fleet readiness</span>
                      <span className="font-medium text-white">{activeShare}% active</span>
                    </div>
                    <ProportionalBar
                      label="Fleet readiness breakdown"
                      className="bg-white/12"
                      segments={[
                        { key: "active", label: "Active", value: cards.active, color: "#2DD4BF" },
                        { key: "workshop", label: "In maintenance", value: cards.inMaintenance, color: "#D49174" },
                        { key: "other", label: "Inactive or sold", value: inactiveOther, color: "#64748B" },
                      ]}
                    />
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/12 pt-4 tabular-nums">
                  <div>
                    <p className="text-xs text-sidebar-muted">Active</p>
                    <p className="mt-0.5 font-display text-xl font-semibold">{cards.active.toLocaleString("en-US")}</p>
                  </div>
                  <div>
                    <p className="text-xs text-sidebar-muted">Workshop</p>
                    <p className="mt-0.5 font-display text-xl font-semibold">{cards.inMaintenance.toLocaleString("en-US")}</p>
                  </div>
                  <div>
                    <p className="text-xs text-sidebar-muted">Drivers</p>
                    <p className="mt-0.5 font-display text-xl font-semibold">{(cards.drivers ?? 0).toLocaleString("en-US")}</p>
                  </div>
                </div>
              </div>

              {/* Right Ruled Telemetry Ledger */}
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div className="grid flex-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  <div className="p-4 sm:p-5 xl:p-6">
                    <p className="text-xs font-medium text-muted">Monthly spend</p>
                    <p className="mt-2 font-display text-2xl leading-tight font-semibold tracking-tight text-ink tabular-nums xl:text-3xl">
                      {costs.isLoading ? "..." : costs.data ? formatSar(costs.data.data.total) : "Unavailable"}
                    </p>
                    <p className="mt-1.5 text-xs text-muted">Recorded in {monthLabel}</p>
                  </div>

                  <div className="p-4 sm:p-5 xl:p-6">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-muted">Unpaid obligations</p>
                      <Link to="/emi" className="shrink-0 text-xs font-medium text-brand-deep hover:underline">
                        Open EMI
                      </Link>
                    </div>
                    <p
                      className={cn(
                        "mt-2 font-display text-2xl leading-tight font-semibold tracking-tight tabular-nums xl:text-3xl",
                        unpaidHalalas > 0 ? "text-status-warn" : "text-ink",
                      )}
                    >
                      {unpaid.isLoading ? "..." : unpaid.data ? formatSar(unpaidHalalas) : "Unavailable"}
                    </p>
                    <p className="mt-1.5 text-xs text-muted tabular-nums">
                      {unpaidEmis.length} EMI, {unpaidViolations.length} Saher violations
                    </p>
                  </div>

                  <div className="p-4 sm:p-5 xl:p-6">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-muted">Renewals this month</p>
                      <Link to="/alerts" className="shrink-0 text-xs font-medium text-brand-deep hover:underline">
                        Open alerts
                      </Link>
                    </div>
                    <p
                      className={cn(
                        "mt-2 font-display text-2xl leading-tight font-semibold tracking-tight tabular-nums xl:text-3xl",
                        urgent > 0 ? "text-status-danger" : "text-ink",
                      )}
                    >
                      {(cards.monthlyExpiries?.total ?? 0).toLocaleString("en-US")}
                    </p>
                    <p className="mt-1.5 text-xs text-muted tabular-nums">
                      {urgent > 0 ? `${urgent} overdue or expired` : `${capacity}% of ${fleetLimit.toLocaleString("en-US")} fleet limit`}
                    </p>
                  </div>
                </div>

                {/* Operational Briefing Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/60 px-4 py-3 sm:px-5 xl:px-6">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-xs",
                        briefing.tone === "danger"
                          ? "bg-status-danger"
                          : briefing.tone === "warn"
                            ? "bg-status-warn"
                            : briefing.tone === "ok"
                              ? "bg-status-ok"
                              : "bg-brand",
                      )}
                      aria-hidden="true"
                    />
                    <p className="text-xs leading-5 text-ink">{briefing.text}</p>
                    <Link to={briefing.href} className="shrink-0 text-xs font-semibold text-brand-deep hover:underline">
                      {briefing.action}
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    {quickLinks.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-xs font-medium text-muted transition-colors duration-150 hover:bg-card hover:text-ink sm:px-2.5"
                      >
                        <item.icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main Asymmetric Operations Workspace */}
          <div className="grid items-start gap-6 xl:grid-cols-12">
            {/* Primary Left Ledger (7 columns) */}
            <div className="space-y-6 xl:col-span-7">
              <section className="rounded-lg border border-line bg-card">
                <SectionHeading
                  title={view === "fleet" ? "Fleet status distribution" : "Monthly spend by category"}
                  detail={view === "fleet" ? "Active units, assignments, maintenance, and open alerts" : `Recorded costs across ${monthLabel}`}
                  action={
                    <div className="inline-flex rounded-md border border-line bg-canvas p-0.5" role="tablist" aria-label="Chart view">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={view === "fleet"}
                        onClick={() => setView("fleet")}
                        className={cn(
                          "cursor-pointer rounded-sm px-2.5 py-1 text-xs font-medium transition-colors duration-150",
                          view === "fleet" ? "bg-card text-ink" : "text-muted hover:text-ink",
                        )}
                      >
                        Fleet status
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={view === "costs"}
                        onClick={() => setView("costs")}
                        className={cn(
                          "cursor-pointer rounded-sm px-2.5 py-1 text-xs font-medium transition-colors duration-150",
                          view === "costs" ? "bg-card text-ink" : "text-muted hover:text-ink",
                        )}
                      >
                        Monthly costs
                      </button>
                    </div>
                  }
                />

                <div className="p-5">
                  {view === "costs" && costs.isLoading ? <Skeleton className="h-48 w-full" /> : null}
                  {view === "costs" && costs.isError ? <p className="flex h-44 items-center text-sm text-muted">Could not load monthly costs.</p> : null}
                  {view === "fleet" ? (
                    <ColumnChart items={fleetItems} formatAxis={(value) => Math.round(value).toLocaleString("en-US")} />
                  ) : null}
                  {view === "costs" && costs.data ? (
                    <ColumnChart items={costItems} formatValue={(value) => formatSar(value)} formatAxis={compactHalalas} />
                  ) : null}
                </div>

                {/* Integrated Cost Mix Ledger */}
                <div className="border-t border-line px-5 py-4">
                  <div className="mb-3 flex items-baseline justify-between gap-3">
                    <h3 className="text-sm font-semibold text-ink">Cost breakdown</h3>
                    <span className="text-sm font-semibold text-ink tabular-nums">
                      {costs.isLoading ? "..." : costs.data ? formatSar(costs.data.data.total) : "Unavailable"}
                    </span>
                  </div>

                  {costs.isError ? <p className="text-sm text-muted">Could not load cost breakdown.</p> : null}
                  {costs.data && costShown.length === 0 ? (
                    <p className="text-sm text-muted">No costs recorded in {monthLabel}.</p>
                  ) : null}

                  {costShown.length > 0 ? (
                    <>
                      <ProportionalBar
                        label="Monthly cost share by category"
                        segments={costShown.map((item) => ({
                          key: item.label,
                          label: item.name,
                          value: item.value,
                          color: item.color,
                        }))}
                      />
                      <ul className="mt-3 divide-y divide-line/60 text-xs tabular-nums sm:text-sm">
                        {costShown.map((item) => (
                          <li key={item.label} className="flex items-center justify-between gap-2 py-2 sm:gap-3">
                            <span className="flex min-w-0 items-center gap-2">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-xs" style={{ background: item.color }} />
                              <span className="truncate text-ink">{item.name}</span>
                            </span>
                            <span className="flex shrink-0 items-center gap-2.5 sm:gap-4">
                              <span className="font-medium text-ink">{formatSar(item.value)}</span>
                              <span className="w-8 text-right text-xs text-muted sm:w-10">{Math.round((item.value / costTotal) * 100)}%</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </div>
              </section>

              {/* Fleet Coverage & Capacity Ledger */}
              <section className="rounded-lg border border-line bg-card">
                <SectionHeading
                  title="Fleet utilization and capacity"
                  detail={`${cards.totalVehicles.toLocaleString("en-US")} of ${fleetLimit.toLocaleString("en-US")} licensed vehicle slots used`}
                  action={
                    <Link to="/vehicles" className="text-xs font-medium text-brand-deep hover:underline">
                      Open vehicle register
                    </Link>
                  }
                />
                <ul className="divide-y divide-line px-5">
                  {readinessRows.map((row) => {
                    const pct = row.total === 0 ? 0 : Math.round((row.current / row.total) * 100);
                    return (
                      <li key={row.label} className="py-4">
                        <div className="flex items-baseline justify-between gap-3 text-sm tabular-nums">
                          <span className="font-medium text-ink">{row.label}</span>
                          <span className="text-ink">
                            <span className="font-semibold">{row.current.toLocaleString("en-US")}</span>
                            <span className="text-muted"> / {row.total.toLocaleString("en-US")} ({pct}%)</span>
                          </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-sm bg-canvas">
                          <div className="h-full rounded-sm" style={{ width: `${pct}%`, background: row.color }} />
                        </div>
                        <p className="mt-1.5 text-xs text-muted">{row.detail}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>

            {/* Right Attention Queue & Audit Trail (5 columns) */}
            <div className="space-y-6 xl:col-span-5">
              <section className="rounded-lg border border-line bg-card">
                <SectionHeading
                  title="Needs attention"
                  detail="Expiring documents and overdue services within 30 days"
                  action={
                    <Link to="/alerts" className="text-xs font-medium text-brand-deep hover:underline">
                      View all
                    </Link>
                  }
                />
                <div className="px-5 py-2">
                  {attention.isLoading ? <Skeleton className="my-3 h-28" /> : null}
                  {attention.isError ? <p className="py-4 text-sm text-muted">Could not load items that need attention.</p> : null}
                  {!attention.isLoading && !attention.isError && dueItems.length === 0 ? (
                    <div className="py-5">
                      <EmptyState
                        title="No renewals or services due"
                        detail="Expiring insurance, istimara, licenses, iqama, and overdue maintenance will appear here."
                      />
                    </div>
                  ) : null}
                  {!attention.isLoading && dueItems.length > 0 ? (
                    <ul className="divide-y divide-line">
                      {dueItems.slice(0, 7).map((item, index) => {
                        const Icon = attentionIcon(item.kind);
                        return (
                          <li key={`${item.title}-${index}`}>
                            <Link
                              to={item.vehicleId ? `/vehicles/${item.vehicleId}` : "/drivers"}
                              className="flex items-center gap-3 py-3 transition-colors duration-150 hover:bg-brand-soft/35 -mx-2 rounded-md px-2"
                            >
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-canvas text-ink">
                                <Icon className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-ink">{item.title}</span>
                                <span className="block truncate text-xs text-muted">{item.kind}</span>
                              </span>
                              <span className="shrink-0 text-right tabular-nums">
                                <span className="block text-xs text-muted">{formatDate(item.dueDate)}</span>
                                <span className="mt-1 inline-flex">
                                  <Badge code={item.status.code} label={item.status.label} />
                                </span>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </div>
              </section>

              <section className="rounded-lg border border-line bg-card">
                <SectionHeading title="Recent activity" detail="Latest additions, edits, and removals" />
                <div className="px-5 py-2">
                  {activity.isLoading ? <Skeleton className="my-3 h-24" /> : null}
                  {activity.isError ? <p className="py-4 text-sm text-muted">Could not load recent activity.</p> : null}
                  {!activity.isLoading && !activity.isError && (activity.data?.data.length ?? 0) === 0 ? (
                    <p className="py-6 text-center text-sm text-muted">No recent record changes.</p>
                  ) : null}
                  {!activity.isLoading && (activity.data?.data.length ?? 0) > 0 ? (
                    <ul className="divide-y divide-line">
                      {activity.data?.data.map((row) => (
                        <li key={row.id} className="flex items-center gap-3 py-3">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-canvas text-muted">
                            <ClipboardList className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink">
                              {recordLabels[row.collectionName] ?? row.collectionName}
                            </span>
                            <span className="block truncate text-xs text-muted tabular-nums">{formatWhen(row.at)}</span>
                          </span>
                          <span
                            className={cn(
                              "shrink-0 text-xs font-medium",
                              row.action === "delete"
                                ? "text-status-danger"
                                : row.action === "create"
                                  ? "text-brand-deep"
                                  : "text-muted",
                            )}
                          >
                            {actionLabels[row.action] ?? row.action}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
