import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bell,
  Briefcase,
  Building,
  CarFront,
  CircleDollarSign,
  FileSpreadsheet,
  FolderKanban,
  Fuel,
  HardHat,
  Layers,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  PlusCircle,
  Search,
  Settings,
  Shield,
  Sun,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { SwapIcon } from "./ui";
import { api } from "../lib/api";
import { cn } from "../lib/cn";
import { applyTheme, currentTheme, type ThemeName } from "../lib/theme";
import type { ListResponse, SessionUser, Status } from "../types";

type ModuleKey = "fleet" | "hr" | "equipment";

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  badgeCount?: number;
  exact?: boolean;
};

type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

type ModuleTabDef = {
  key: ModuleKey;
  label: string;
  shortLabel: string;
  defaultPath: string;
  icon: typeof CarFront;
  ctaLabel: string;
  ctaTo: string;
  groups: NavGroup[];
};

function buildModuleTabs(
  user: SessionUser,
  unreadMessages: number,
  openAlertsCount: number,
): ModuleTabDef[] {
  const isSuper = user.role === "super_admin";
  const enabled = user.modules && user.modules.length > 0 ? user.modules : ["fleet", "hr", "equipment"];
  const tabs: ModuleTabDef[] = [];

  if (enabled.includes("fleet") || isSuper) {
    tabs.push({
      key: "fleet",
      label: "Fleet Management",
      shortLabel: "Fleet",
      defaultPath: "/dashboard",
      icon: CarFront,
      ctaLabel: "Add vehicle",
      ctaTo: "/vehicles",
      groups: [
        {
          id: "fleet-overview",
          label: "Overview",
          items: [
            { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
          ],
        },
        {
          id: "fleet-ops",
          label: "Operations",
          items: [
            { to: "/vehicles", label: "Vehicles", icon: CarFront },
            { to: "/drivers", label: "Drivers", icon: Users },
            { to: "/messages", label: "Messages", icon: MessageSquare, badgeCount: unreadMessages },
          ],
        },
        {
          id: "fleet-finance",
          label: "Finance and fuel",
          items: [
            { to: "/insurance", label: "Insurance", icon: Shield },
            { to: "/emi", label: "EMI", icon: CircleDollarSign },
            { to: "/fuel", label: "Fuel logs", icon: Fuel },
          ],
        },
        {
          id: "fleet-admin",
          label: "Compliance",
          items: [
            { to: "/alerts", label: "Alerts", icon: Bell, badgeCount: openAlertsCount },
            ...(isSuper ? [{ to: "/platform", label: "Companies", icon: Building }] : []),
            { to: "/settings", label: "Settings", icon: Settings },
          ],
        },
      ],
    });
  }

  if (enabled.includes("hr") || isSuper) {
    tabs.push({
      key: "hr",
      label: "Human Resources (HR)",
      shortLabel: "HR",
      defaultPath: "/hr",
      icon: Briefcase,
      ctaLabel: "Add employee",
      ctaTo: "/hr/employees?action=new",
      groups: [
        {
          id: "hr-overview",
          label: "Overview",
          items: [
            { to: "/hr", label: "HR overview", icon: LayoutDashboard, exact: true },
          ],
        },
        {
          id: "hr-workforce",
          label: "Employees",
          items: [
            { to: "/hr/employees", label: "Employee register", icon: UserCheck, exact: true },
            { to: "/hr/employees?action=new", label: "New employee", icon: UserPlus, exact: true },
            { to: "/hr/employees?action=import", label: "Bulk import", icon: FileSpreadsheet, exact: true },
          ],
        },
        {
          id: "hr-compliance",
          label: "Compliance",
          items: [
            { to: "/hr/employees?expiring=30", label: "Expiring docs", icon: AlertTriangle, exact: true },
            { to: "/hr?lookups=open", label: "Departments", icon: Layers, exact: true },
            { to: "/alerts", label: "Alerts", icon: Bell, badgeCount: openAlertsCount },
          ],
        },
        ...(isSuper
          ? [
              {
                id: "hr-system",
                label: "System",
                items: [
                  { to: "/platform", label: "Companies", icon: Building },
                  { to: "/settings", label: "Settings", icon: Settings },
                ],
              },
            ]
          : []),
      ],
    });
  }

  if (enabled.includes("equipment") || isSuper) {
    tabs.push({
      key: "equipment",
      label: "Equipment Management",
      shortLabel: "Equipment",
      defaultPath: "/equipment",
      icon: HardHat,
      ctaLabel: "Add equipment",
      ctaTo: "/equipment/assets?action=new",
      groups: [
        {
          id: "eq-overview",
          label: "Overview",
          items: [
            { to: "/equipment", label: "Equipment overview", icon: LayoutDashboard, exact: true },
          ],
        },
        {
          id: "eq-register",
          label: "Assets",
          items: [
            { to: "/equipment/assets", label: "Equipment register", icon: Wrench, exact: true },
            { to: "/equipment/assets?action=new", label: "New equipment", icon: PlusCircle, exact: true },
            { to: "/equipment/assets?action=import", label: "Bulk import", icon: FileSpreadsheet, exact: true },
          ],
        },
        {
          id: "eq-deployment",
          label: "Site mobilization",
          items: [
            { to: "/equipment/mobilizations", label: "Mobilizations", icon: MapPin },
            { to: "/equipment?categories=open", label: "Categories", icon: FolderKanban, exact: true },
            { to: "/alerts", label: "Alerts", icon: Bell, badgeCount: openAlertsCount },
          ],
        },
        ...(isSuper
          ? [
              {
                id: "eq-system",
                label: "System",
                items: [
                  { to: "/platform", label: "Companies", icon: Building },
                  { to: "/settings", label: "Settings", icon: Settings },
                ],
              },
            ]
          : []),
      ],
    });
  }

  return tabs;
}

function detectModuleFromPath(pathname: string, current: ModuleKey): ModuleKey {
  if (pathname.startsWith("/hr")) return "hr";
  if (pathname.startsWith("/equipment")) return "equipment";
  if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/vehicles") ||
    pathname.startsWith("/drivers") ||
    pathname.startsWith("/messages") ||
    pathname.startsWith("/insurance") ||
    pathname.startsWith("/emi") ||
    pathname.startsWith("/fuel")
  ) {
    return "fleet";
  }
  return current;
}

function isNavItemActive(item: NavItem, pathname: string, search: string): boolean {
  const fullCurrent = `${pathname}${search}`;
  if (item.to.includes("?")) {
    return fullCurrent === item.to;
  }
  if (search && (pathname === "/hr" || pathname === "/hr/employees" || pathname === "/equipment" || pathname === "/equipment/assets")) {
    return false;
  }
  if (item.exact) {
    return pathname === item.to;
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

type SearchResult = {
  vehicles: Array<{ id: string; plateNumber: string; make: string; model: string }>;
  drivers: Array<{ id: string; name: string; mobileMasked: string }>;
};

type AlertRow = { id: string; message: string; status: Status; dueDate: string | null; createdAt: string | null };

function roleLabel(role: SessionUser["role"]) {
  if (role === "super_admin") return "Super admin";
  if (role === "company_admin") return "Company admin";
  return role.replace(/_/g, " ");
}

function initials(name: string) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "AD"
  );
}

function SearchResults({ search }: { search: UseQueryResult<{ data: SearchResult }> }) {
  return (
    <div className="menu-pop elevation-popover absolute top-11 right-0 left-0 z-50 rounded-[12px] bg-card p-1.5">
      {search.isLoading ? <p className="px-2.5 py-3 text-sm text-muted">Searching...</p> : null}
      {search.isError ? <p className="px-2.5 py-3 text-sm text-status-danger">Search failed. Try again.</p> : null}
      {search.data?.data.vehicles.map((vehicle) => (
        <Link key={vehicle.id} to={`/vehicles/${vehicle.id}`} className="flex items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-sm transition-colors duration-150 hover:bg-brand-soft">
          <span className="font-medium text-ink">{vehicle.plateNumber}</span>
          <span className="truncate text-xs text-muted">{vehicle.make} {vehicle.model}</span>
        </Link>
      ))}
      {search.data?.data.drivers.map((driver) => (
        <Link key={driver.id} to="/drivers" className="flex items-center justify-between gap-2 rounded-[6px] px-2.5 py-2 text-sm transition-colors duration-150 hover:bg-brand-soft">
          <span className="font-medium text-ink">{driver.name}</span>
          <span className="text-xs text-muted tabular-nums">{driver.mobileMasked}</span>
        </Link>
      ))}
      {search.data && search.data.data.vehicles.length + search.data.data.drivers.length === 0 ? (
        <p className="px-2.5 py-3 text-sm text-muted">No matching vehicles or drivers.</p>
      ) : null}
    </div>
  );
}

function useDebounced(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export function AppShell({ user }: { user: SessionUser }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [activeModule, setActiveModule] = useState<ModuleKey>(() =>
    detectModuleFromPath(location.pathname, "fleet"),
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeName>(() => currentTheme());
  const [panel, setPanel] = useState<"search" | "account" | "alerts" | null>(null);
  const [query, setQuery] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const term = useDebounced(query.trim(), 250);

  const alerts = useQuery({
    queryKey: ["alerts", "shell"],
    queryFn: () => api<ListResponse<AlertRow>>("/alerts?limit=8"),
  });
  const messageUnread = useQuery({
    queryKey: ["message-unread"],
    queryFn: () => api<{ data: { unread: number } }>("/messages/unread"),
    refetchInterval: 15000,
  });
  const search = useQuery({
    queryKey: ["search", term],
    queryFn: () => api<{ data: SearchResult }>(`/dashboard/search?q=${encodeURIComponent(term)}`),
    enabled: term.length >= 2 && panel === "search",
  });

  const openAlerts = (alerts.data?.data ?? []).filter((alert) => alert.status.code === "open");
  const unreadMessages = messageUnread.data?.data.unread ?? 0;

  const moduleTabs = buildModuleTabs(user, unreadMessages, openAlerts.length);
  const currentTab = moduleTabs.find((t) => t.key === activeModule) ?? moduleTabs[0];

  useEffect(() => {
    setActiveModule((prev) => detectModuleFromPath(location.pathname, prev));
    setMobileOpen(false);
    setPanel(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setPanel(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function signOut() {
    setSigningOut(true);
    void api("/auth/logout", { method: "POST" }).finally(() => {
      window.location.assign("/login");
    });
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  }

  function onSearch(event: FormEvent) {
    event.preventDefault();
    setPanel("search");
  }

  function handleSelectModule(tab: ModuleTabDef) {
    setActiveModule(tab.key);
    navigate(tab.defaultPath);
  }

  return (
    <div className="box-border flex h-[100dvh] min-h-[100dvh] w-full flex-col overflow-hidden bg-canvas">
      {/* Primary Command Band (Steel Hull #202B3A, matches AxetPro mark flush) */}
      <header className="relative z-40 shrink-0">
        <div className="bg-sidebar text-white">
          <div className="mx-auto flex h-[58px] max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
            <div className="flex h-full min-w-0 items-center gap-2 sm:gap-4 lg:gap-5">
              <button
                type="button"
                className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-[6px] text-white/90 transition-[transform,background-color] duration-150 ease-out hover:bg-sidebar-active active:scale-[0.96] lg:hidden"
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((v) => !v)}
              >
                <SwapIcon
                  active={mobileOpen}
                  className="h-5 w-5"
                  idleIcon={<Menu className="h-5 w-5" strokeWidth={1.75} />}
                  activeIcon={<X className="h-5 w-5" strokeWidth={1.75} />}
                />
              </button>

              <Link
                to="/dashboard"
                className="flex shrink-0 items-center rounded-md py-1"
                aria-label="AxetPro Dashboard"
              >
                <img src="/logos/logo-dark.svg" alt="AxetPro" className="h-7 w-auto sm:h-9" />
              </Link>

              <span className="hidden h-5 w-px bg-white/15 md:block" aria-hidden="true" />

              {/* Module Switcher: Fleet Management, Human Resources (HR), Equipment Management */}
              <nav className="hidden h-full items-stretch gap-1 md:flex" aria-label="Platform modules">
                {moduleTabs.map((tab) => {
                  const isSelected = currentTab?.key === tab.key;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => handleSelectModule(tab)}
                      aria-current={isSelected ? "page" : undefined}
                      className={cn(
                        "relative inline-flex cursor-pointer items-center gap-2 px-3.5 text-[13px] font-medium transition-colors duration-150",
                        isSelected
                          ? "bg-sidebar-active/90 text-white"
                          : "text-sidebar-muted hover:bg-white/5 hover:text-white",
                      )}
                    >
                      <Icon
                        className={cn("h-4 w-4 shrink-0", isSelected ? "text-[#5EEAD4]" : "text-sidebar-muted")}
                        strokeWidth={isSelected ? 2 : 1.5}
                        aria-hidden="true"
                      />
                      <span className="hidden xl:inline">{tab.label}</span>
                      <span className="xl:hidden">{tab.shortLabel}</span>
                      {isSelected ? (
                        <span className="absolute right-0 bottom-0 left-0 h-[3px] bg-brand" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Right Global Controls */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <form onSubmit={onSearch} className="relative hidden w-48 lg:block xl:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-muted"
                  aria-hidden="true"
                />
                <input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPanel("search");
                  }}
                  onFocus={() => setPanel("search")}
                  onBlur={() => {
                    window.setTimeout(() => setPanel((current) => (current === "search" ? null : current)), 180);
                  }}
                  placeholder="Search plate or driver"
                  aria-label="Search plate or driver"
                  className="h-9 w-full rounded-md border border-white/15 bg-white/8 pe-3 ps-8 text-xs text-white outline-none transition-[border-color,background-color] duration-150 placeholder:text-sidebar-muted/85 focus:border-[#5EEAD4] focus:bg-white/14"
                />
                {panel === "search" && term.length >= 2 ? <SearchResults search={search} /> : null}
              </form>

              <div className="relative">
                <button
                  type="button"
                  className="relative inline-flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-white/15 bg-white/6 px-2.5 text-white/90 transition-[transform,background-color,color] duration-150 ease-out hover:bg-white/12 hover:text-white active:scale-[0.96]"
                  aria-label="Open alerts"
                  aria-expanded={panel === "alerts"}
                  onClick={() => setPanel((current) => (current === "alerts" ? null : "alerts"))}
                >
                  <Bell className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  {openAlerts.length > 0 ? (
                    <span className="rounded-[4px] bg-accent px-1.5 py-0.5 text-[11px] leading-none font-semibold text-white tabular-nums">
                      {openAlerts.length > 9 ? "9+" : openAlerts.length}
                    </span>
                  ) : null}
                </button>
                {panel === "alerts" ? (
                  <div className="menu-pop elevation-popover fixed inset-x-3 top-[64px] z-50 max-h-[calc(100dvh-80px)] overflow-y-auto rounded-[12px] bg-card p-1.5 text-ink sm:absolute sm:inset-x-auto sm:top-11 sm:right-0 sm:w-80">
                    <div className="flex items-center justify-between border-b border-line px-2.5 pb-2 pt-1.5">
                      <p className="text-xs font-semibold text-ink">Open alerts</p>
                      <span className="text-xs text-muted tabular-nums">{openAlerts.length}</span>
                    </div>
                    {alerts.isLoading ? <p className="px-2.5 py-3 text-sm text-muted">Loading alerts...</p> : null}
                    {alerts.isError ? <p className="px-2.5 py-3 text-sm text-status-danger">Could not load alerts.</p> : null}
                    {alerts.data && openAlerts.length === 0 ? <p className="px-2.5 py-3 text-sm text-muted">No open alerts right now.</p> : null}
                    <ul className="mt-1 divide-y divide-line/60">
                      {openAlerts.slice(0, 5).map((alert) => (
                        <li key={alert.id} className="px-2.5 py-2 text-xs leading-5 text-ink">
                          <p className="line-clamp-2">{alert.message}</p>
                        </li>
                      ))}
                    </ul>
                    <Link to="/alerts" className="mt-1 block rounded-[6px] border-t border-line px-2.5 pt-2 pb-1.5 text-xs font-medium text-brand-deep transition-colors duration-150 hover:bg-brand-soft">
                      View all alerts
                    </Link>
                  </div>
                ) : null}
              </div>

              <div className="relative">
                <button
                  type="button"
                  className="flex h-9 cursor-pointer items-center gap-2 rounded-[6px] border border-white/15 bg-white/6 ps-1.5 pe-2.5 text-white transition-[transform,background-color] duration-150 ease-out hover:bg-white/12 active:scale-[0.96]"
                  aria-label="Account menu"
                  aria-expanded={panel === "account"}
                  onClick={() => setPanel((current) => (current === "account" ? null : "account"))}
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[4px] bg-brand text-[11px] font-semibold text-white">
                    {initials(user.name)}
                  </span>
                  <span className="hidden max-w-[7.5rem] truncate text-xs font-medium text-white/95 lg:block">
                    {user.name}
                  </span>
                </button>
                {panel === "account" ? (
                  <div className="menu-pop elevation-popover fixed inset-x-3 top-[64px] z-50 rounded-[12px] bg-card p-1.5 text-ink sm:absolute sm:inset-x-auto sm:top-11 sm:right-0 sm:w-56">
                    <div className="border-b border-line px-2.5 py-2">
                      <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email ?? roleLabel(user.role)}</p>
                    </div>
                    <div className="py-1">
                      <Link to="/settings" className="block rounded-[6px] px-2.5 py-1.5 text-sm text-ink transition-colors duration-150 hover:bg-brand-soft">
                        Settings
                      </Link>
                      {user.role === "super_admin" ? (
                        <Link to="/platform" className="block rounded-[6px] px-2.5 py-1.5 text-sm text-ink transition-colors duration-150 hover:bg-brand-soft">
                          Companies
                        </Link>
                      ) : null}
                      <button
                        type="button"
                        className="flex w-full cursor-pointer items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-start text-sm text-ink transition-colors duration-150 hover:bg-brand-soft"
                        onClick={toggleTheme}
                      >
                        <SwapIcon
                          active={theme === "dark"}
                          idleIcon={<Moon className="h-4 w-4 text-muted" strokeWidth={1.5} />}
                          activeIcon={<Sun className="h-4 w-4 text-muted" strokeWidth={1.5} />}
                        />
                        {theme === "dark" ? "Light theme" : "Dark theme"}
                      </button>
                    </div>
                    <div className="border-t border-line pt-1.5">
                      <button
                        type="button"
                        className="elevation-control flex h-8 w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-card px-2 text-xs font-medium text-ink transition-[transform,background-color] duration-150 ease-out hover:bg-canvas active:scale-[0.96] disabled:opacity-60"
                        disabled={signingOut}
                        onClick={signOut}
                      >
                        <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        {signingOut ? "Signing out..." : "Sign out"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {currentTab ? (
                <Link
                  to={currentTab.ctaTo}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[6px] bg-brand ps-2.5 pe-3 text-xs font-medium text-white shadow-[0_1px_2px_oklch(0_0_0/0.2)] transition-[transform,background-color] duration-150 ease-out hover:bg-brand-strong active:scale-[0.96]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span className="hidden sm:inline">{currentTab.ctaLabel}</span>
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {/* Sub-Navigation Strip (Desktop) */}
        {currentTab ? (
          <div className="hidden border-b border-line bg-card lg:block">
            <div className="mx-auto flex h-11 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
              <nav className="flex h-full min-w-0 items-center gap-1 overflow-x-auto" aria-label={`${currentTab.label} navigation`}>
                {currentTab.groups.map((group, groupIndex) => (
                  <div key={group.id} className="flex h-full items-center">
                    {groupIndex > 0 ? <span className="mx-2 h-4 w-px shrink-0 bg-line" aria-hidden="true" /> : null}
                    <div className="flex h-full items-center gap-0.5">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = isNavItemActive(item, location.pathname, location.search);
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "relative inline-flex h-full shrink-0 items-center gap-1.5 px-2.5 text-[13px] whitespace-nowrap transition-colors duration-150",
                              active
                                ? "font-semibold text-ink"
                                : "font-normal text-muted hover:text-ink",
                            )}
                          >
                            <Icon
                              className={cn("h-3.5 w-3.5 shrink-0", active ? "text-brand" : "text-muted")}
                              strokeWidth={active ? 2 : 1.5}
                              aria-hidden="true"
                            />
                            <span>{item.label}</span>
                            {item.badgeCount && item.badgeCount > 0 ? (
                              <span className="rounded-sm bg-brand-soft px-1.5 py-0.5 text-[11px] leading-none font-semibold text-brand-deep tabular-nums">
                                {item.badgeCount > 9 ? "9+" : item.badgeCount}
                              </span>
                            ) : null}
                            {active ? (
                              <span className="absolute right-2 bottom-0 left-2 h-[2px] bg-brand" aria-hidden="true" />
                            ) : null}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>

              {user.companyName ? (
                <span className="hidden shrink-0 text-xs text-muted xl:inline">
                  {user.companyName}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Mobile & Tablet Drawer Navigation */}
        {mobileOpen && currentTab ? (
          <div className="max-h-[calc(100dvh-58px)] overflow-y-auto border-b border-line bg-card px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-md sm:px-6 lg:hidden">
            {/* Mobile & Tablet Global Search */}
            <form onSubmit={onSearch} className="relative mb-3">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPanel("search");
                }}
                onFocus={() => setPanel("search")}
                placeholder="Search plate or driver"
                aria-label="Search plate or driver"
                className="h-10 w-full rounded-[6px] border border-line bg-canvas pe-3 ps-9 text-sm text-ink outline-none placeholder:text-muted focus:border-brand focus:bg-card focus:ring-2 focus:ring-brand/25"
              />
              {panel === "search" && term.length >= 2 ? <SearchResults search={search} /> : null}
            </form>

            <div className="mb-3 grid grid-cols-3 gap-1.5 md:hidden">
              {moduleTabs.map((tab) => {
                const isSelected = currentTab.key === tab.key;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleSelectModule(tab)}
                    className={cn(
                      "flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border px-2 py-2 text-xs font-medium transition-[transform,background-color] duration-150 ease-out active:scale-[0.96]",
                      isSelected
                        ? "border-brand bg-brand-soft text-brand-deep"
                        : "border-line bg-card text-muted",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={isSelected ? 2 : 1.5} aria-hidden="true" />
                    <span className="truncate">{tab.shortLabel}</span>
                  </button>
                );
              })}
            </div>
            <div className="space-y-3">
              {currentTab.groups.map((group) => (
                <div key={group.id}>
                  <p className="mb-1 px-2 text-xs font-medium text-muted">{group.label}</p>
                  <div className="grid grid-cols-1 gap-1 min-[400px]:grid-cols-2 sm:grid-cols-3">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isNavItemActive(item, location.pathname, location.search);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className={cn(
                            "flex items-center gap-2 rounded-[6px] px-2.5 py-2 text-sm transition-colors duration-150",
                            active
                              ? "bg-brand-soft font-medium text-brand-deep"
                              : "text-ink hover:bg-canvas",
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0 text-muted" strokeWidth={active ? 2 : 1.5} aria-hidden="true" />
                          <span className="truncate">{item.label}</span>
                          {item.badgeCount && item.badgeCount > 0 ? (
                            <span className="ms-auto rounded-[4px] bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                              {item.badgeCount > 9 ? "9+" : item.badgeCount}
                            </span>
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </header>

      {panel === "account" || panel === "alerts" ? (
        <button type="button" className="fixed inset-0 z-30 cursor-default" aria-label="Close panel" onClick={() => setPanel(null)} />
      ) : null}

      <main key={`${location.pathname}${location.search}`} className="page-enter min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-canvas">
        <div className="mx-auto w-full max-w-[1440px] px-3 py-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
