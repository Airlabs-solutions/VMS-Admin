import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ProportionalBar } from "../components/Charts";
import { DateField } from "../components/DateField";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  PageHeader,
  Panel,
  PhoneInput,
  SelectInput,
  StateMessage,
  Tabs,
  TextArea,
  TextInput,
  linkClass,
} from "../components/ui";
import { ApiError, api, download } from "../lib/api";
import { cn } from "../lib/cn";
import { formatDate } from "../lib/format";
import { transliterateNameToArabic } from "../lib/transliterateName";

type StatusObj = { code: string; label: string };
type MoneyObj = { halalas: number; sar: number };

type HrDashboardData = {
  totalHeadcount: number;
  byStatus: {
    active?: number;
    probation?: number;
    on_leave?: number;
    terminated?: number;
  };
  byNationality: Array<{ nationality: string; count: number }>;
  documentWindows: {
    expired: number;
    within30Days: number;
    within60Days: number;
    within90Days: number;
  };
  upcomingExpiries: Array<{
    id: string;
    employeeId: string;
    employeeName: string;
    employeeNumber: string;
    docType: string;
    expiryDate: string | null;
    daysLeft: number;
    status: StatusObj;
  }>;
  probationEndingSoon: Array<{
    id: string;
    employeeNumber: string;
    nameEn: string;
    department: string;
    probationEndDate: string | null;
    daysLeft: number;
  }>;
  contractsEndingSoon: Array<{
    id: string;
    employeeId: string;
    employeeName: string;
    employeeNumber: string;
    position: string;
    endDate: string | null;
    daysLeft: number;
  }>;
};

type EmployeeDto = {
  id: string;
  employeeNumber: string;
  nameEn: string;
  nameAr: string;
  nationality: string;
  gender: string;
  dateOfBirth: string | null;
  jobTitle: string;
  department: string;
  branch: string;
  employmentStatus: StatusObj | string;
  joinDate: string | null;
  probationEndDate: string | null;
  mobileMasked: string;
  mobile?: string;
  email: string;
  iqamaMasked: string;
  iqamaNumber?: string;
  iqamaExpiry: string | null;
  iqamaStatus: StatusObj | null;
  passportMasked: string;
  passportNumber?: string;
  passportExpiry: string | null;
  passportStatus?: StatusObj | null;
  borderNumberMasked: string;
  emergencyContact?: { name: string; relation: string; mobile: string };
  customFields?: Record<string, unknown>;
};

type LookupItem = { id: string; kind: "department" | "branch" | "job_title"; name: string; code: string };

function formatSar(amount: number | MoneyObj | undefined | null) {
  const val = typeof amount === "object" && amount !== null ? amount.sar : Number(amount ?? 0);
  return `SAR ${Number(val || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function normalizeStatus(status: StatusObj | string | undefined | null): StatusObj {
  if (!status) return { code: "valid", label: "Active" };
  if (typeof status === "object") return status;
  if (status === "active") return { code: "valid", label: "Active" };
  if (status === "probation") return { code: "expiring", label: "Probation" };
  if (status === "on_leave") return { code: "expiring", label: "On leave" };
  if (status === "suspended") return { code: "expiring", label: "Suspended" };
  return { code: "expired", label: "Terminated" };
}

export function HrDashboardPage() {
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();
  const dashboard = useQuery({
    queryKey: ["hr-dashboard"],
    queryFn: () => api<{ data: HrDashboardData }>("/hr/dashboard"),
  });
  const lookups = useQuery({
    queryKey: ["hr-lookups"],
    queryFn: () => api<{ data: LookupItem[] }>("/hr/lookups"),
  });

  const [showLookups, setShowLookups] = useState(() => searchParams.get("lookups") === "open");
  useEffect(() => {
    setShowLookups(searchParams.get("lookups") === "open");
  }, [searchParams]);
  const [lookupKind, setLookupKind] = useState<"department" | "branch" | "job_title">("department");
  const [lookupName, setLookupName] = useState("");
  const [lookupCode, setLookupCode] = useState("");

  const addLookup = useMutation({
    mutationFn: (body: { kind: string; name: string; code: string }) =>
      api("/hr/lookups", { method: "POST", body }),
    onSuccess: () => {
      setLookupName("");
      setLookupCode("");
      void qc.invalidateQueries({ queryKey: ["hr-lookups"] });
    },
  });

  const removeLookup = useMutation({
    mutationFn: (id: string) => api(`/hr/lookups/${id}`, { method: "DELETE" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["hr-lookups"] }),
  });

  if (dashboard.isLoading) return <StateMessage>Loading HR dashboard...</StateMessage>;
  if (dashboard.isError || !dashboard.data?.data) {
    return (
      <ErrorState
        title="Could not load HR dashboard"
        detail={dashboard.error instanceof ApiError ? dashboard.error.message : "Check that the HR module is enabled."}
        onRetry={() => void dashboard.refetch()}
      />
    );
  }

  const d = dashboard.data.data;
  const byStatus = d.byStatus ?? {};
  const windows = d.documentWindows ?? { expired: 0, within30Days: 0, within60Days: 0, within90Days: 0 };
  const upcomingExpiries = d.upcomingExpiries ?? [];
  const byNationality = d.byNationality ?? [];
  const probationEndingSoon = d.probationEndingSoon ?? [];
  const contractsEndingSoon = d.contractsEndingSoon ?? [];

  const totalHeadcount = d.totalHeadcount ?? 0;
  const activeCount = byStatus.active ?? 0;
  const probationCount = byStatus.probation ?? 0;
  const onLeaveCount = byStatus.on_leave ?? 0;
  const urgentDocs = (windows.expired ?? 0) + (windows.within30Days ?? 0);
  const maxNationality = Math.max(1, ...byNationality.map((row) => row.count));
  const lookupKindLabel: Record<string, string> = {
    department: "Department",
    branch: "Branch",
    job_title: "Job title",
  };
  const safeDate = (val?: string | null) => {
    if (!val) return "-";
    return formatDate(val) || val;
  };

  return (
    <div className="space-y-6">
      <h1 className="sr-only">Human Resources Dashboard</h1>

      {/* Split Architectural Workforce Command Surface */}
      <section className="overflow-hidden rounded-lg border border-line bg-card">
        <div className="flex flex-col lg:flex-row">
          <div className="flex flex-col justify-between bg-sidebar p-4 text-white sm:p-5 lg:w-[300px] lg:shrink-0 xl:w-[340px] xl:p-6">
            <div>
              <p className="text-xs font-medium text-sidebar-muted">Human Resources (HR)</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="font-display text-4xl leading-none font-semibold tracking-tight tabular-nums sm:text-5xl">
                  {totalHeadcount.toLocaleString("en-US")}
                </p>
                <span className="text-sm text-sidebar-muted">employees</span>
              </div>

              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between text-xs text-sidebar-muted tabular-nums">
                  <span>Workforce status</span>
                  <span className="font-medium text-white">
                    {totalHeadcount > 0 ? `${Math.round((activeCount / totalHeadcount) * 100)}% active` : "No records"}
                  </span>
                </div>
                <ProportionalBar
                  label="Workforce status mix"
                  className="bg-white/12"
                  segments={[
                    { key: "active", label: "Active", value: activeCount, color: "#2DD4BF" },
                    { key: "probation", label: "Probation", value: probationCount, color: "#D49174" },
                    { key: "leave", label: "On leave", value: onLeaveCount, color: "#94A3B8" },
                  ]}
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/12 pt-4 tabular-nums">
              <div>
                <p className="text-xs text-sidebar-muted">Active</p>
                <p className="mt-0.5 font-display text-xl font-semibold">{activeCount.toLocaleString("en-US")}</p>
              </div>
              <div>
                <p className="text-xs text-sidebar-muted">Probation</p>
                <p className="mt-0.5 font-display text-xl font-semibold">{probationCount.toLocaleString("en-US")}</p>
              </div>
              <div>
                <p className="text-xs text-sidebar-muted">On leave</p>
                <p className="mt-0.5 font-display text-xl font-semibold">{onLeaveCount.toLocaleString("en-US")}</p>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div className="grid flex-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="p-4 sm:p-5 xl:p-6">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted">Documents due in 30 days</p>
                  <Link to="/hr/employees?expiring=30" className="shrink-0 text-xs font-medium text-brand-deep hover:underline">
                    Review list
                  </Link>
                </div>
                <p
                  className={cn(
                    "mt-2 font-display text-2xl leading-tight font-semibold tracking-tight tabular-nums xl:text-3xl",
                    urgentDocs > 0 ? "text-status-danger" : "text-ink",
                  )}
                >
                  {urgentDocs.toLocaleString("en-US")}
                </p>
                <p className="mt-1.5 text-xs text-muted tabular-nums">
                  {windows.expired ?? 0} expired, {windows.within30Days ?? 0} expiring soon
                </p>
              </div>

              <div className="p-4 sm:p-5 xl:p-6">
                <p className="text-xs font-medium text-muted">Probation ending in 30 days</p>
                <p className="mt-2 font-display text-2xl leading-tight font-semibold tracking-tight text-ink tabular-nums xl:text-3xl">
                  {probationEndingSoon.length.toLocaleString("en-US")}
                </p>
                <p className="mt-1.5 text-xs text-muted">Employees approaching confirmation</p>
              </div>

              <div className="p-4 sm:p-5 xl:p-6">
                <p className="text-xs font-medium text-muted">Contracts ending in 60 days</p>
                <p className="mt-2 font-display text-2xl leading-tight font-semibold tracking-tight text-ink tabular-nums xl:text-3xl">
                  {contractsEndingSoon.length.toLocaleString("en-US")}
                </p>
                <p className="mt-1.5 text-xs text-muted">Fixed-term renewals upcoming</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas/60 px-4 py-3 sm:px-5 xl:px-6">
              <p className="text-xs text-muted tabular-nums">
                Compliance horizon: <span className="font-medium text-ink">{windows.within60Days ?? 0}</span> due in 60 days,{" "}
                <span className="font-medium text-ink">{windows.within90Days ?? 0}</span> due in 90 days.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" type="button" className="h-8 min-h-8 px-3 text-xs" onClick={() => setShowLookups((v) => !v)}>
                  {showLookups ? "Hide departments" : "Departments and lookups"}
                </Button>
                <Link
                  to="/hr/employees"
                  className="inline-flex h-8 items-center justify-center rounded-md bg-brand px-3 text-xs font-medium text-white hover:bg-brand-strong"
                >
                  Open employee register
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {showLookups ? (
        <Panel className="space-y-4 p-5">
          <h2 className="font-display text-lg font-semibold text-ink">Departments, branches, and job titles</h2>
          <form
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              if (!lookupName.trim()) return;
              addLookup.mutate({ kind: lookupKind, name: lookupName.trim(), code: lookupCode.trim() });
            }}
          >
            <Field label="Type">
              <SelectInput value={lookupKind} onChange={(e) => setLookupKind(e.target.value as any)}>
                <option value="department">Department</option>
                <option value="branch">Branch</option>
                <option value="job_title">Job title</option>
              </SelectInput>
            </Field>
            <Field label="Name">
              <TextInput value={lookupName} onChange={(e) => setLookupName(e.target.value)} placeholder="e.g. Heavy Operations" required />
            </Field>
            <Field label="Code">
              <TextInput value={lookupCode} onChange={(e) => setLookupCode(e.target.value)} placeholder="e.g. OPS-02" />
            </Field>
            <div className="flex items-end">
              <Button type="submit" disabled={addLookup.isPending}>
                {addLookup.isPending ? "Saving..." : "Add lookup"}
              </Button>
            </div>
          </form>
          <DataTable
            columns={["Type", "Name", "Code", "Action"]}
            rows={(lookups.data?.data ?? []).map((item) => [
              lookupKindLabel[item.kind] ?? item.kind.replace("_", " "),
              item.name,
              item.code || "-",
              <Button
                key={item.id}
                variant="ghost"
                className="h-8 min-h-8 px-2 text-xs text-status-danger"
                onClick={() => removeLookup.mutate(item.id)}
              >
                Remove
              </Button>,
            ])}
          />
        </Panel>
      ) : null}

      {/* Main Asymmetric HR Workspace */}
      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Documents expiring within 90 days</h2>
                <p className="text-xs text-muted">Iqama, passports, and work compliance renewals</p>
              </div>
              <Link to="/hr/employees?expiring=30" className="text-xs font-medium text-brand-deep hover:underline">
                Filter expiring
              </Link>
            </div>
            <DataTable
              columns={["Employee", "Document", "Expiry date", "Remaining", "Status"]}
              rows={upcomingExpiries.map((doc) => [
                <Link key={doc.id} to={`/hr/employees/${doc.employeeId}`} className={linkClass}>
                  {doc.employeeName} <span className="text-muted font-normal">({doc.employeeNumber})</span>
                </Link>,
                doc.docType,
                safeDate(doc.expiryDate),
                `${doc.daysLeft}d`,
                <Badge key={doc.id} code={doc.status?.code} label={doc.status?.label || "Valid"} />,
              ])}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-ink">Probation ending within 30 days</h2>
              <DataTable
                columns={["Employee", "Department", "Probation end", "Days left"]}
                rows={probationEndingSoon.map((emp) => [
                  <Link key={emp.id} to={`/hr/employees/${emp.id}`} className={linkClass}>
                    {emp.nameEn} <span className="text-muted font-normal">({emp.employeeNumber})</span>
                  </Link>,
                  emp.department || "-",
                  safeDate(emp.probationEndDate),
                  `${emp.daysLeft}d`,
                ])}
              />
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-ink">Fixed-term contracts ending in 60 days</h2>
              <DataTable
                columns={["Employee", "Position", "End date", "Days left"]}
                rows={contractsEndingSoon.map((c) => [
                  <Link key={c.id} to={`/hr/employees/${c.employeeId}`} className={linkClass}>
                    {c.employeeName} <span className="text-muted font-normal">({c.employeeNumber})</span>
                  </Link>,
                  c.position || "-",
                  safeDate(c.endDate),
                  `${c.daysLeft}d`,
                ])}
              />
            </div>
          </div>
        </div>

        {/* Right Workforce Composition Ledger */}
        <aside className="rounded-lg border border-line bg-card xl:col-span-4">
          <div className="border-b border-line px-5 py-3.5">
            <h2 className="font-display text-lg font-semibold text-ink">Headcount by nationality</h2>
            <p className="mt-0.5 text-xs text-muted">Distribution across active workforce</p>
          </div>
          <div className="p-5">
            {byNationality.length === 0 ? (
              <p className="text-sm text-muted">No employee nationality records yet.</p>
            ) : (
              <ul className="space-y-3.5 tabular-nums">
                {byNationality.map((row) => {
                  const width = Math.round((row.count / maxNationality) * 100);
                  const share = totalHeadcount > 0 ? Math.round((row.count / totalHeadcount) * 100) : 0;
                  return (
                    <li key={row.nationality}>
                      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate font-medium text-ink">{row.nationality}</span>
                        <span className="shrink-0 text-xs text-muted">
                          <span className="font-semibold text-ink">{row.count}</span> ({share}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-sm bg-canvas">
                        <div className="h-full rounded-sm bg-brand" style={{ width: `${width}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export function EmployeesPage() {
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [nationality, setNationality] = useState("");
  const [expiringWithinDays, setExpiringWithinDays] = useState(() => searchParams.get("expiring") ?? "");
  const [debouncedQ, setDebouncedQ] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQ(q.trim()), 200);
    return () => window.clearTimeout(id);
  }, [q]);

  const [showColumns, setShowColumns] = useState(false);
  const [cols, setCols] = useState({
    nationality: true,
    department: true,
    branch: false,
    joinDate: true,
  });

  const [showCreate, setShowCreate] = useState(() => searchParams.get("action") === "new");
  const [showImport, setShowImport] = useState(() => searchParams.get("action") === "import");

  useEffect(() => {
    setShowCreate(searchParams.get("action") === "new");
    setShowImport(searchParams.get("action") === "import");
    setExpiringWithinDays(searchParams.get("expiring") ?? "");
  }, [searchParams]);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<any>(null);
  const [formError, setFormError] = useState("");
  const [customEmpNo, setCustomEmpNo] = useState(false);

  const [form, setForm] = useState({
    employeeNumber: "",
    nameEn: "",
    nameAr: "",
    nationality: "Saudi Arabia",
    gender: "male",
    jobTitle: "",
    department: "",
    branch: "",
    employmentStatus: "active",
    joinDate: new Date().toISOString().slice(0, 10),
    probationEndDate: "",
    mobile: "+9665",
    email: "",
    iqamaNumber: "",
    iqamaExpiry: "",
    passportNumber: "",
    passportExpiry: "",
  });

  const params = new URLSearchParams();
  if (debouncedQ) params.set("q", debouncedQ);
  if (nationality.trim()) params.set("nationality", nationality.trim());
  if (expiringWithinDays) params.set("expiring", expiringWithinDays);

  const employees = useQuery({
    queryKey: ["hr-employees", params.toString()],
    queryFn: () => api<{ data: EmployeeDto[]; meta: { total: number } }>(`/hr/employees?${params.toString()}`),
    placeholderData: keepPreviousData,
  });

  const nextAutoEmpNo = (() => {
    let max = 0;
    for (const emp of employees.data?.data ?? []) {
      const m = emp.employeeNumber?.match(/^EMP-(\d+)$/i);
      if (m) max = Math.max(max, Number(m[1]));
    }
    return `EMP-${String(max + 1).padStart(4, "0")}`;
  })();

  const createMutation = useMutation({
    mutationFn: () =>
      api<{ data: EmployeeDto }>("/hr/employees", {
        method: "POST",
        body: {
          ...form,
          employeeNumber: customEmpNo ? form.employeeNumber : "",
          probationEndDate: form.probationEndDate || undefined,
          passportNumber: form.passportNumber || undefined,
          passportExpiry: form.passportExpiry || undefined,
        },
      }),
    onSuccess: () => {
      setShowCreate(false);
      setCustomEmpNo(false);
      setFormError("");
      void qc.invalidateQueries({ queryKey: ["hr-employees"] });
      void qc.invalidateQueries({ queryKey: ["hr-dashboard"] });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof ApiError ? err.message : "Failed to create employee");
    },
  });

  const previewImportMutation = useMutation({
    mutationFn: async (dryRun: boolean) => {
      if (!importFile) throw new Error("Choose an Excel file first");
      const fd = new FormData();
      fd.append("file", importFile);
      return api<{ data: any }>(`/hr/employees/import?dryRun=${dryRun ? "true" : "false"}`, {
        method: "POST",
        form: fd,
      });
    },
    onSuccess: (res, dryRun) => {
      if (dryRun) {
        setImportPreview(res.data);
      } else {
        setShowImport(false);
        setImportPreview(null);
        setImportFile(null);
        void qc.invalidateQueries({ queryKey: ["hr-employees"] });
        void qc.invalidateQueries({ queryKey: ["hr-dashboard"] });
      }
    },
  });


  const tableColumns = [
    "Emp #",
    "Name",
    ...(cols.nationality ? ["Nationality"] : []),
    "Job Title",
    ...(cols.department ? ["Department"] : []),
    ...(cols.branch ? ["Branch"] : []),
    "Iqama / ID",
    "Iqama Expiry",
    "Mobile",
    ...(cols.joinDate ? ["Join Date"] : []),
    "Status",
  ];

  const rows = (employees.data?.data ?? []).map((emp) => {
    const empBadge = normalizeStatus(emp.employmentStatus);
    return [
      <Link key={emp.id} to={`/hr/employees/${emp.id}`} className={linkClass}>
        {emp.employeeNumber}
      </Link>,
      <div key={`${emp.id}-name`}>
        <Link to={`/hr/employees/${emp.id}`} className="font-medium text-ink hover:text-brand-deep">
          {emp.nameEn}
        </Link>
        {emp.nameAr ? <p className="text-xs text-muted">{emp.nameAr}</p> : null}
      </div>,
      ...(cols.nationality ? [emp.nationality || "-"] : []),
      emp.jobTitle || "-",
      ...(cols.department ? [emp.department || "-"] : []),
      ...(cols.branch ? [emp.branch || "-"] : []),
      emp.iqamaMasked,
      emp.iqamaStatus ? (
        <div key={`${emp.id}-iq`} className="flex items-center gap-1.5">
          <span>{emp.iqamaExpiry}</span>
          <Badge code={emp.iqamaStatus.code} label={emp.iqamaStatus.label} />
        </div>
      ) : (
        emp.iqamaExpiry || "-"
      ),
      emp.mobileMasked,
      ...(cols.joinDate ? [emp.joinDate || "-"] : []),
      <Badge key={`${emp.id}-st`} code={empBadge.code} label={empBadge.label} />,
    ];
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employees"
        description="Manage employee records, identity documents, sponsorship, contracts, and salary structures."
      >
        <Button variant="secondary" type="button" onClick={() => setShowColumns((v) => !v)}>
          Columns
        </Button>
        <Button
          variant="secondary"
          type="button"
          onClick={() => void download(`/hr/employees/export.xlsx?${params.toString()}`, "employees.xlsx")}
        >
          Export Excel
        </Button>
        <Button variant="secondary" type="button" onClick={() => setShowImport((v) => !v)}>
          Bulk Import
        </Button>
        <Button type="button" onClick={() => setShowCreate((v) => !v)}>
          {showCreate ? "Close Form" : "Add Employee"}
        </Button>
      </PageHeader>

      {showColumns ? (
        <Panel className="p-4 flex flex-wrap gap-4 items-center text-sm">
          <span className="font-medium text-ink">Visible columns:</span>
          {(["nationality", "department", "branch", "joinDate"] as const).map((key) => (
            <label key={key} className="inline-flex items-center gap-2 text-ink">
              <input
                type="checkbox"
                checked={cols[key]}
                onChange={(e) => setCols((prev) => ({ ...prev, [key]: e.target.checked }))}
              />
              {key === "joinDate" ? "Join Date" : key.charAt(0).toUpperCase() + key.slice(1)}
            </label>
          ))}
        </Panel>
      ) : null}

      {showImport ? (
        <Panel className="p-4 space-y-4">
          <h2 className="text-base font-semibold text-ink">Bulk Import Employees from Excel (.xlsx)</h2>
          <p className="text-xs text-muted">
            Expected columns: Employee #, Name (EN), Name (AR), Nationality, Gender, Job Title, Department, Branch, Join Date, Mobile, Email, Iqama / ID, Iqama Expiry.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => {
                setImportFile(e.target.files?.[0] ?? null);
                setImportPreview(null);
              }}
              className="text-sm text-ink"
            />
            <Button
              variant="secondary"
              type="button"
              disabled={!importFile || previewImportMutation.isPending}
              onClick={() => previewImportMutation.mutate(true)}
            >
              Validate & Preview
            </Button>
            {importPreview && importPreview.validCount > 0 ? (
              <Button
                type="button"
                disabled={previewImportMutation.isPending}
                onClick={() => previewImportMutation.mutate(false)}
              >
                Import {importPreview.validCount} Valid Rows
              </Button>
            ) : null}
          </div>
          {importPreview ? (
            <div className="space-y-2 text-sm">
              <p className="font-medium text-ink">
                Total rows: {importPreview.totalRows} | Valid: {importPreview.validCount} | Errors: {importPreview.invalidCount ?? 0}
              </p>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {showCreate ? (
        <Panel className="p-5 space-y-4">
          <h2 className="text-base font-semibold text-ink">New Employee Record</h2>
          {formError ? <p className="text-sm text-status-danger">{formError}</p> : null}
          <form
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              createMutation.mutate();
            }}
          >
            <Field label="Employee Number">
              <div className="flex gap-2">
                <TextInput
                  value={customEmpNo ? form.employeeNumber : nextAutoEmpNo}
                  disabled={!customEmpNo}
                  onChange={(e) => setForm({ ...form, employeeNumber: e.target.value })}
                  placeholder="EMP-0001"
                  className="tabular-nums"
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="shrink-0 px-3 text-xs"
                  onClick={() => {
                    if (customEmpNo) {
                      setCustomEmpNo(false);
                      setForm({ ...form, employeeNumber: "" });
                    } else {
                      setCustomEmpNo(true);
                    }
                  }}
                >
                  {customEmpNo ? "Auto" : "Custom"}
                </Button>
              </div>
            </Field>
            <Field label="Name (English, as on Iqama)" required>
              <TextInput
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                required
              />
            </Field>
            <Field label="Name (Arabic)">
              <div className="flex gap-2">
                <TextInput
                  dir="rtl"
                  value={form.nameAr}
                  onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="shrink-0 px-3 text-xs"
                  disabled={!form.nameEn.trim()}
                  onClick={() => setForm({ ...form, nameAr: transliterateNameToArabic(form.nameEn) })}
                >
                  Auto-fill
                </Button>
              </div>
            </Field>
            <Field label="Nationality" required>
              <TextInput
                value={form.nationality}
                onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                required
              />
            </Field>
            <Field label="Iqama / National ID (10 digits)" required>
              <TextInput
                value={form.iqamaNumber}
                onChange={(e) => setForm({ ...form, iqamaNumber: e.target.value })}
                required
              />
            </Field>
            <Field label="Iqama Expiry Date" required>
              <DateField
                value={form.iqamaExpiry}
                onChange={(iqamaExpiry) => setForm({ ...form, iqamaExpiry })}
                required
              />
            </Field>
            <Field label="Mobile" required>
              <PhoneInput
                value={form.mobile}
                onChange={(mobile) => setForm({ ...form, mobile })}
                required
              />
            </Field>
            <Field label="Email">
              <TextInput
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="Job Title">
              <TextInput
                value={form.jobTitle}
                onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              />
            </Field>
            <Field label="Department">
              <TextInput
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
              />
            </Field>
            <Field label="Branch">
              <TextInput
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
              />
            </Field>
            <Field label="Join Date" required>
              <DateField
                value={form.joinDate}
                onChange={(joinDate) => setForm({ ...form, joinDate })}
                required
              />
            </Field>
            <Field label="Probation End Date">
              <DateField
                value={form.probationEndDate}
                onChange={(probationEndDate) => setForm({ ...form, probationEndDate })}
              />
            </Field>
            <Field label="Passport Number">
              <TextInput
                value={form.passportNumber}
                onChange={(e) => setForm({ ...form, passportNumber: e.target.value })}
              />
            </Field>
            <Field label="Passport Expiry">
              <DateField
                value={form.passportExpiry}
                onChange={(passportExpiry) => setForm({ ...form, passportExpiry })}
              />
            </Field>
            <div className="flex items-end gap-2">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Saving..." : "Save Employee"}
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      {rows.length > 0 || Boolean(q || nationality || expiringWithinDays) ? (
      <Panel className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <TextInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, Emp #, Iqama, mobile..."
          />
          <TextInput
            value={nationality}
            onChange={(e) => setNationality(e.target.value)}
            placeholder="Filter nationality..."
          />
          <SelectInput value={expiringWithinDays} onChange={(e) => setExpiringWithinDays(e.target.value)}>
            <option value="">All document states</option>
            <option value="30">Docs expiring in 30 days</option>
            <option value="60">Docs expiring in 60 days</option>
            <option value="90">Docs expiring in 90 days</option>
          </SelectInput>
        </div>
      </Panel>
      ) : null}

      {employees.isLoading ? (
        <StateMessage>Loading employees...</StateMessage>
      ) : employees.isError ? (
        <ErrorState
          title="Could not load employees"
          detail={employees.error instanceof ApiError ? employees.error.message : "Failed to fetch employee list."}
          onRetry={() => void employees.refetch()}
        />
      ) : rows.length === 0 ? (
        q || nationality || expiringWithinDays ? (
          <EmptyState
            title="No employees match these filters"
            detail="Try clearing or adjusting your search filters."
          />
        ) : (
          <EmptyState
            icon={<Users className="h-6 w-6" aria-hidden="true" />}
            title="Add employees and manage HR records"
            detail="Register staff profiles to track iqamas, passports, contracts, attendance, and payroll."
            action={<Button onClick={() => setShowCreate(true)}>Add Employee</Button>}
          />
        )
      ) : (
        <DataTable columns={tableColumns} rows={rows} />
      )}
    </div>
  );
}

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [tab, setTab] = useState("details");

  const detail = useQuery({
    queryKey: ["hr-employee", id],
    queryFn: () =>
      api<{
        data: {
          employee: EmployeeDto;
          documents: Array<{
            id: string;
            docType: string;
            label?: string;
            number: string;
            issueDate: string | null;
            expiryDate: string;
            isCurrent?: boolean;
            status: StatusObj;
          }>;
          sponsorship: {
            sponsorName: string;
            sponsorFileNumber: string;
            qiwaReference: string;
            muqeemReference: string;
            currentStatus: StatusObj | string;
            transferHistory: Array<{
              fromSponsor: string;
              toSponsor: string;
              transferDate: string | null;
              referenceNumber?: string;
              notes: string;
            }>;
          } | null;
          contracts: Array<{
            id: string;
            version: number;
            contractType: StatusObj | string;
            position: string;
            startDate: string | null;
            endDate: string | null;
            probationDays: number;
            noticePeriodDays: number;
            workingHoursPerWeek: number;
            isCurrent: boolean;
            notes: string;
          }>;
          events: Array<{
            id: string;
            type: string;
            eventDate: string | null;
            title: string;
            notes: string;
          }>;
          salaries: Array<{
            id: string;
            effectiveDate: string | null;
            basic: MoneyObj;
            housing: MoneyObj;
            transport: MoneyObj;
            otherAllowances: MoneyObj;
            total: MoneyObj;
            commissionRule: string;
            bankCode: string;
            ibanMasked: string;
            paymentMethod: string;
            isCurrent: boolean;
            notes: string;
          }> | null;
        };
      }>(`/hr/employees/${id}`),
    enabled: Boolean(id),
  });

  // Document form
  const [docForm, setDocForm] = useState({
    docType: "iqama",
    number: "",
    issueDate: "",
    expiryDate: "",
    notes: "",
  });
  const addDoc = useMutation({
    mutationFn: () =>
      api(`/hr/employees/${id}/documents`, {
        method: "POST",
        body: { ...docForm, issueDate: docForm.issueDate || undefined },
      }),
    onSuccess: () => {
      setDocForm({ docType: "iqama", number: "", issueDate: "", expiryDate: "", notes: "" });
      void qc.invalidateQueries({ queryKey: ["hr-employee", id] });
    },
  });

  // Sponsorship form
  const [sponsorForm, setSponsorForm] = useState({
    sponsorName: "",
    sponsorFileNumber: "",
    qiwaReference: "",
    muqeemReference: "",
    currentStatus: "under_company",
    fromSponsor: "",
    toSponsor: "",
    transferDate: "",
    referenceNumber: "",
  });
  const saveSponsor = useMutation({
    mutationFn: () =>
      api(`/hr/employees/${id}/sponsorship`, {
        method: "PUT",
        body: {
          sponsorName: sponsorForm.sponsorName || detail.data?.data.sponsorship?.sponsorName || "Main Establishment",
          sponsorFileNumber: sponsorForm.sponsorFileNumber || detail.data?.data.sponsorship?.sponsorFileNumber || "",
          qiwaReference: sponsorForm.qiwaReference || detail.data?.data.sponsorship?.qiwaReference || "",
          muqeemReference: sponsorForm.muqeemReference || detail.data?.data.sponsorship?.muqeemReference || "",
          currentStatus: sponsorForm.currentStatus,
          newTransfer:
            sponsorForm.fromSponsor && sponsorForm.toSponsor && sponsorForm.transferDate
              ? {
                  fromSponsor: sponsorForm.fromSponsor,
                  toSponsor: sponsorForm.toSponsor,
                  transferDate: sponsorForm.transferDate,
                  referenceNumber: sponsorForm.referenceNumber,
                }
              : undefined,
        },
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["hr-employee", id] }),
  });

  // Contract form
  const [contractForm, setContractForm] = useState({
    contractType: "fixed",
    position: "",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: "",
    probationDays: "90",
    noticePeriodDays: "60",
    workingHoursPerWeek: "48",
    notes: "",
  });
  const addContract = useMutation({
    mutationFn: () =>
      api(`/hr/employees/${id}/contracts`, {
        method: "POST",
        body: {
          contractType: contractForm.contractType,
          position: contractForm.position || detail.data?.data.employee?.jobTitle || "Employee",
          startDate: contractForm.startDate,
          endDate: contractForm.endDate || undefined,
          probationDays: Number(contractForm.probationDays),
          noticePeriodDays: Number(contractForm.noticePeriodDays),
          workingHoursPerWeek: Number(contractForm.workingHoursPerWeek),
          notes: contractForm.notes,
        },
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["hr-employee", id] }),
  });

  // Salary form
  const [salaryForm, setSalaryForm] = useState({
    effectiveDate: new Date().toISOString().slice(0, 10),
    basicSar: "4000",
    housingSar: "1000",
    transportSar: "500",
    otherAllowancesSar: "0",
    bankCode: "RJHI",
    iban: "",
    paymentMethod: "wps_bank",
    commissionRule: "",
    notes: "",
  });
  const addSalary = useMutation({
    mutationFn: () =>
      api(`/hr/employees/${id}/salary`, {
        method: "POST",
        body: {
          effectiveDate: salaryForm.effectiveDate,
          basicSar: Number(salaryForm.basicSar),
          housingSar: Number(salaryForm.housingSar),
          transportSar: Number(salaryForm.transportSar),
          otherAllowancesSar: Number(salaryForm.otherAllowancesSar),
          bankCode: salaryForm.bankCode,
          iban: salaryForm.iban,
          paymentMethod: salaryForm.paymentMethod,
          commissionRule: salaryForm.commissionRule,
          notes: salaryForm.notes,
        },
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["hr-employee", id] }),
  });

  // Event form
  const [eventForm, setEventForm] = useState({
    type: "promoted",
    eventDate: new Date().toISOString().slice(0, 10),
    title: "",
    notes: "",
  });
  const addEvent = useMutation({
    mutationFn: () =>
      api(`/hr/employees/${id}/events`, {
        method: "POST",
        body: eventForm,
      }),
    onSuccess: () => {
      setEventForm({ ...eventForm, title: "", notes: "" });
      void qc.invalidateQueries({ queryKey: ["hr-employee", id] });
    },
  });

  if (detail.isLoading) return <StateMessage>Loading employee profile...</StateMessage>;
  if (detail.isError || !detail.data?.data?.employee) {
    return (
      <ErrorState
        title="Could not load employee profile"
        detail={detail.error instanceof ApiError ? detail.error.message : "Employee not found"}
        onRetry={() => void detail.refetch()}
      />
    );
  }

  const payload = detail.data.data;
  const emp = payload.employee;
  const documents = payload.documents ?? [];
  const contracts = payload.contracts ?? [];
  const events = payload.events ?? [];
  const salaries = payload.salaries;
  const sponsorship = payload.sponsorship;
  const empBadge = normalizeStatus(emp.employmentStatus);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${emp.nameEn} (${emp.employeeNumber})`}
        description={`${emp.jobTitle || "No title"} | ${emp.department || "No department"} | ${emp.branch || "Main branch"}`}
      >
        <Badge code={empBadge.code} label={empBadge.label} />
        <Link
          to="/hr/employees"
          className="inline-flex h-10 items-center justify-center rounded-md border border-line bg-card px-3.5 text-sm font-medium text-ink hover:border-brand"
        >
          Back to Employees
        </Link>
      </PageHeader>

      <Tabs
        label="Employee profile sections"
        value={tab}
        onChange={setTab}
        options={[
          { id: "details", label: "Details" },
          { id: "documents", label: `Documents (${documents.length})` },
          { id: "sponsorship", label: "Sponsorship" },
          { id: "contract", label: `Contracts (${contracts.length})` },
          { id: "salary", label: "Salary Structure" },
          { id: "timeline", label: `Timeline (${events.length})` },
        ]}
      />

      {tab === "details" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel className="p-5 space-y-3">
            <h2 className="text-base font-semibold text-ink">Personal & Employment Information</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Employee Number</dt>
                <dd className="font-medium text-ink">{emp.employeeNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Name (English)</dt>
                <dd className="font-medium text-ink">{emp.nameEn}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Name (Arabic)</dt>
                <dd className="font-medium text-ink">{emp.nameAr || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Nationality</dt>
                <dd className="font-medium text-ink">{emp.nationality}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Iqama / National ID</dt>
                <dd className="font-medium text-ink">{emp.iqamaNumber || emp.iqamaMasked}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Iqama Expiry</dt>
                <dd className="font-medium text-ink">{emp.iqamaExpiry || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Passport</dt>
                <dd className="font-medium text-ink">{emp.passportNumber || emp.passportMasked || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Mobile</dt>
                <dd className="font-medium text-ink">{emp.mobile || emp.mobileMasked}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Join Date</dt>
                <dd className="font-medium text-ink">{emp.joinDate || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Probation End Date</dt>
                <dd className="font-medium text-ink">{emp.probationEndDate || "-"}</dd>
              </div>
            </dl>
          </Panel>

          <Panel className="p-5 space-y-3">
            <h2 className="text-base font-semibold text-ink">Emergency Contact</h2>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted">Contact Name</dt>
                <dd className="font-medium text-ink">{emp.emergencyContact?.name || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Relationship</dt>
                <dd className="font-medium text-ink">{emp.emergencyContact?.relation || "-"}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Contact Mobile</dt>
                <dd className="font-medium text-ink">{emp.emergencyContact?.mobile || "-"}</dd>
              </div>
            </dl>
          </Panel>
        </div>
      ) : null}

      {tab === "documents" ? (
        <div className="space-y-5">
          <Panel className="p-5 space-y-4">
            <h2 className="text-base font-semibold text-ink">Add or Renew Compliance Document</h2>
            <form
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                addDoc.mutate();
              }}
            >
              <Field label="Document Type">
                <SelectInput value={docForm.docType} onChange={(e) => setDocForm({ ...docForm, docType: e.target.value })}>
                  <option value="iqama">Iqama / Residency ID</option>
                  <option value="passport">Passport</option>
                  <option value="border_number">Border Number</option>
                  <option value="visa">Work Visa</option>
                  <option value="exit_reentry_permit">Exit / Re-Entry Permit</option>
                  <option value="medical_insurance">Medical Insurance</option>
                  <option value="driving_license">Driving License</option>
                  <option value="professional_certificate">Professional Certificate</option>
                </SelectInput>
              </Field>
              <Field label="Document Number">
                <TextInput
                  value={docForm.number}
                  onChange={(e) => setDocForm({ ...docForm, number: e.target.value })}
                  required
                />
              </Field>
              <Field label="Issue Date">
                <DateField
                  value={docForm.issueDate}
                  onChange={(issueDate) => setDocForm({ ...docForm, issueDate })}
                />
              </Field>
              <Field label="Expiry Date">
                <DateField
                  value={docForm.expiryDate}
                  onChange={(expiryDate) => setDocForm({ ...docForm, expiryDate })}
                  required
                />
              </Field>
              <div className="flex items-end">
                <Button type="submit" disabled={addDoc.isPending}>
                  {addDoc.isPending ? "Saving..." : "Save Document"}
                </Button>
              </div>
            </form>
          </Panel>

          <DataTable
            columns={["Document Type", "Number", "Issue Date", "Expiry Date", "Status"]}
            rows={documents.map((doc) => [
              doc.label || doc.docType.replace(/_/g, " ").toUpperCase(),
              doc.number,
              doc.issueDate || "-",
              doc.expiryDate,
              <Badge key={doc.id} code={doc.status?.code} label={doc.status?.label || "Valid"} />,
            ])}
          />
        </div>
      ) : null}

      {tab === "sponsorship" ? (
        <div className="space-y-5">
          <Panel className="p-5 space-y-4">
            <h2 className="text-base font-semibold text-ink">Sponsorship, Qiwa & Muqeem References</h2>
            {sponsorship ? (
              <div className="grid grid-cols-1 gap-3 border-b border-line pb-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="block text-xs text-muted">Current Sponsor</span>
                  <span className="font-medium text-ink">{sponsorship.sponsorName}</span>
                </div>
                <div>
                  <span className="block text-xs text-muted">Sponsor File #</span>
                  <span className="font-medium text-ink">{sponsorship.sponsorFileNumber || "-"}</span>
                </div>
                <div>
                  <span className="block text-xs text-muted">Qiwa Reference</span>
                  <span className="font-medium text-ink">{sponsorship.qiwaReference || "-"}</span>
                </div>
                <div>
                  <span className="block text-xs text-muted">Muqeem Reference</span>
                  <span className="font-medium text-ink">{sponsorship.muqeemReference || "-"}</span>
                </div>
              </div>
            ) : null}
            <form
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                saveSponsor.mutate();
              }}
            >
              <Field label="Sponsor / Establishment Name">
                <TextInput
                  value={sponsorForm.sponsorName}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, sponsorName: e.target.value })}
                  placeholder={sponsorship?.sponsorName || "Company Establishment"}
                />
              </Field>
              <Field label="Sponsor File Number">
                <TextInput
                  value={sponsorForm.sponsorFileNumber}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, sponsorFileNumber: e.target.value })}
                  placeholder={sponsorship?.sponsorFileNumber || "700XXXXXXX"}
                />
              </Field>
              <Field label="Qiwa Reference Number">
                <TextInput
                  value={sponsorForm.qiwaReference}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, qiwaReference: e.target.value })}
                  placeholder={sponsorship?.qiwaReference || "QW-10023"}
                />
              </Field>
              <Field label="Muqeem Reference Number">
                <TextInput
                  value={sponsorForm.muqeemReference}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, muqeemReference: e.target.value })}
                  placeholder={sponsorship?.muqeemReference || "MQ-88310"}
                />
              </Field>
              <Field label="Transfer From Sponsor">
                <TextInput
                  value={sponsorForm.fromSponsor}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, fromSponsor: e.target.value })}
                />
              </Field>
              <Field label="Transfer To Sponsor">
                <TextInput
                  value={sponsorForm.toSponsor}
                  onChange={(e) => setSponsorForm({ ...sponsorForm, toSponsor: e.target.value })}
                />
              </Field>
              <Field label="Transfer Date">
                <DateField
                  value={sponsorForm.transferDate}
                  onChange={(transferDate) => setSponsorForm({ ...sponsorForm, transferDate })}
                />
              </Field>
              <div className="flex items-end">
                <Button type="submit" disabled={saveSponsor.isPending}>
                  {saveSponsor.isPending ? "Saving..." : "Update Sponsorship"}
                </Button>
              </div>
            </form>
          </Panel>

          <DataTable
            columns={["From Sponsor", "To Sponsor", "Transfer Date", "Reference #", "Notes"]}
            rows={(sponsorship?.transferHistory ?? []).map((t, idx) => [
              t.fromSponsor,
              t.toSponsor,
              t.transferDate || "-",
              t.referenceNumber || "-",
              t.notes || `- (${idx + 1})`,
            ])}
          />
        </div>
      ) : null}

      {tab === "contract" ? (
        <div className="space-y-5">
          <Panel className="p-5 space-y-4">
            <h2 className="text-base font-semibold text-ink">Create New Contract Version</h2>
            <p className="text-xs text-muted">
              Contracts are versioned automatically. Adding a new contract keeps previous versions readable.
            </p>
            <form
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                addContract.mutate();
              }}
            >
              <Field label="Contract Type">
                <SelectInput
                  value={contractForm.contractType}
                  onChange={(e) => setContractForm({ ...contractForm, contractType: e.target.value })}
                >
                  <option value="fixed">Fixed-term</option>
                  <option value="unlimited">Unlimited</option>
                </SelectInput>
              </Field>
              <Field label="Position">
                <TextInput
                  value={contractForm.position}
                  onChange={(e) => setContractForm({ ...contractForm, position: e.target.value })}
                  placeholder={emp.jobTitle || "Position"}
                  required
                />
              </Field>
              <Field label="Start Date">
                <DateField
                  value={contractForm.startDate}
                  onChange={(startDate) => setContractForm({ ...contractForm, startDate })}
                  required
                />
              </Field>
              <Field label="End Date (for Fixed-Term)">
                <DateField
                  value={contractForm.endDate}
                  onChange={(endDate) => setContractForm({ ...contractForm, endDate })}
                />
              </Field>
              <Field label="Probation (Days)">
                <TextInput
                  type="number"
                  value={contractForm.probationDays}
                  onChange={(e) => setContractForm({ ...contractForm, probationDays: e.target.value })}
                />
              </Field>
              <Field label="Notice Period (Days)">
                <TextInput
                  type="number"
                  value={contractForm.noticePeriodDays}
                  onChange={(e) => setContractForm({ ...contractForm, noticePeriodDays: e.target.value })}
                />
              </Field>
              <Field label="Hours / Week">
                <TextInput
                  type="number"
                  value={contractForm.workingHoursPerWeek}
                  onChange={(e) => setContractForm({ ...contractForm, workingHoursPerWeek: e.target.value })}
                />
              </Field>
              <div className="flex items-end">
                <Button type="submit" disabled={addContract.isPending}>
                  {addContract.isPending ? "Saving..." : "Add Contract Version"}
                </Button>
              </div>
            </form>
          </Panel>

          <DataTable
            columns={["Version", "Type", "Position", "Start Date", "End Date", "Probation", "Notice", "State"]}
            rows={contracts.map((c) => {
              const typeLabel = typeof c.contractType === "object" ? c.contractType.label : c.contractType;
              return [
                `v${c.version}`,
                typeLabel,
                c.position,
                c.startDate || "-",
                c.endDate || "Open",
                `${c.probationDays}d`,
                `${c.noticePeriodDays}d`,
                c.isCurrent ? <Badge key={c.id} code="valid" label="Current" /> : "Historical",
              ];
            })}
          />
        </div>
      ) : null}

      {tab === "salary" ? (
        salaries === null ? (
          <EmptyState
            title="Salary access restricted"
            detail="Your role does not include the hr.salary.read permission required to view or manage salary structures."
          />
        ) : (
          <div className="space-y-5">
            <Panel className="p-5 space-y-4">
              <h2 className="text-base font-semibold text-ink">Append Effective-Dated Salary Structure</h2>
              <p className="text-xs text-muted">
                Salary structures are never overwritten. Adding a new effective-dated record preserves historical compensation for audit and WPS.
              </p>
              <form
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  addSalary.mutate();
                }}
              >
                <Field label="Effective Date">
                  <DateField
                    value={salaryForm.effectiveDate}
                    onChange={(effectiveDate) => setSalaryForm({ ...salaryForm, effectiveDate })}
                    required
                  />
                </Field>
                <Field label="Basic Salary (SAR)">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={salaryForm.basicSar}
                    onChange={(e) => setSalaryForm({ ...salaryForm, basicSar: e.target.value })}
                    required
                  />
                </Field>
                <Field label="Housing Allowance (SAR)">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={salaryForm.housingSar}
                    onChange={(e) => setSalaryForm({ ...salaryForm, housingSar: e.target.value })}
                  />
                </Field>
                <Field label="Transport Allowance (SAR)">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={salaryForm.transportSar}
                    onChange={(e) => setSalaryForm({ ...salaryForm, transportSar: e.target.value })}
                  />
                </Field>
                <Field label="Other Allowances (SAR)">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={salaryForm.otherAllowancesSar}
                    onChange={(e) => setSalaryForm({ ...salaryForm, otherAllowancesSar: e.target.value })}
                  />
                </Field>
                <Field label="Bank Code">
                  <TextInput
                    value={salaryForm.bankCode}
                    onChange={(e) => setSalaryForm({ ...salaryForm, bankCode: e.target.value })}
                    placeholder="RJHI / NCB / SABB"
                  />
                </Field>
                <Field label="Saudi IBAN (Encrypted)">
                  <TextInput
                    value={salaryForm.iban}
                    onChange={(e) => setSalaryForm({ ...salaryForm, iban: e.target.value })}
                    placeholder="SA00 0000 0000 0000 0000 0000"
                  />
                </Field>
                <Field label="Payment Method">
                  <SelectInput
                    value={salaryForm.paymentMethod}
                    onChange={(e) => setSalaryForm({ ...salaryForm, paymentMethod: e.target.value })}
                  >
                    <option value="wps_bank">WPS Bank Transfer</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cash">Cash</option>
                    <option value="cheque">Cheque</option>
                  </SelectInput>
                </Field>
                <div className="flex items-end">
                  <Button type="submit" disabled={addSalary.isPending}>
                    {addSalary.isPending ? "Saving..." : "Add Salary Record"}
                  </Button>
                </div>
              </form>
            </Panel>

            <DataTable
              columns={["Effective Date", "Basic", "Housing", "Transport", "Other", "Total Package", "Bank / IBAN", "State"]}
              rows={salaries.map((s) => [
                s.effectiveDate || "-",
                formatSar(s.basic),
                formatSar(s.housing),
                formatSar(s.transport),
                formatSar(s.otherAllowances),
                <span key={s.id} className="font-semibold text-ink">
                  {formatSar(s.total)}
                </span>,
                `${s.bankCode || "-"} (${s.ibanMasked || "No IBAN"})`,
                s.isCurrent ? <Badge key={s.id} code="valid" label="Current" /> : "Historical",
              ])}
            />
          </div>
        )
      ) : null}

      {tab === "timeline" ? (
        <div className="space-y-5">
          <Panel className="p-5 space-y-4">
            <h2 className="text-base font-semibold text-ink">Record Employee Timeline Event</h2>
            <form
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                addEvent.mutate();
              }}
            >
              <Field label="Event Type">
                <SelectInput value={eventForm.type} onChange={(e) => setEventForm({ ...eventForm, type: e.target.value })}>
                  <option value="joined">Joined</option>
                  <option value="promoted">Promoted</option>
                  <option value="transferred">Transferred</option>
                  <option value="warning">Warning</option>
                  <option value="leave">Leave</option>
                  <option value="terminated">Terminated</option>
                </SelectInput>
              </Field>
              <Field label="Event Date">
                <DateField
                  value={eventForm.eventDate}
                  onChange={(eventDate) => setEventForm({ ...eventForm, eventDate })}
                  required
                />
              </Field>
              <Field label="Title / Summary">
                <TextInput
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  placeholder="Promoted to Senior Crane Operator"
                  required
                />
              </Field>
              <div className="flex items-end">
                <Button type="submit" disabled={addEvent.isPending}>
                  {addEvent.isPending ? "Saving..." : "Add Event"}
                </Button>
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <Field label="Notes">
                  <TextArea
                    value={eventForm.notes}
                    onChange={(e) => setEventForm({ ...eventForm, notes: e.target.value })}
                    placeholder="Optional event details..."
                  />
                </Field>
              </div>
            </form>
          </Panel>

          <DataTable
            columns={["Date", "Event Type", "Title", "Notes"]}
            rows={events.map((ev) => [
              ev.eventDate || "-",
              ev.type.toUpperCase(),
              ev.title,
              ev.notes || "-",
            ])}
          />
        </div>
      ) : null}
    </div>
  );
}
