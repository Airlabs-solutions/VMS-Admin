import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CircleDollarSign, Download, Fuel, MapPin, Receipt, Shield, Upload, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge, Button, DataTable, EmptyState, PageHeader, Panel, StateMessage, linkClass } from "../components/ui";
import { ApiError, api, download } from "../lib/api";
import { formatDate, formatKm, formatSar } from "../lib/format";
import type { ListResponse, Money, Status } from "../types";

function Frame({ title, exportPath, children }: { title: string; exportPath: string; children: ReactNode }) {
  return (
    <div>
      <PageHeader title={title}>
        <Button variant="secondary" onClick={() => void download(exportPath, `${title.toLowerCase()}.xlsx`)}>Export Excel</Button>
      </PageHeader>
      {children}
    </div>
  );
}

export function MaintenanceListPage() {
  const rows = useQuery({
    queryKey: ["maint-list"],
    queryFn: () => api<ListResponse<{ id: string; plateNumber: string; serviceType: string; nextDueDate: string | null; nextDueKm: number; status: Status; vehicleId: string }>>("/maintenance/schedules?limit=100"),
  });
  return (
    <Frame title="Maintenance" exportPath="/maintenance/export.xlsx">
      {rows.isLoading ? <StateMessage>Loading maintenance...</StateMessage> : null}
      {rows.data?.data.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" aria-hidden="true" />}
          title="Schedule vehicle maintenance and track due dates"
          detail="Open any vehicle to add service schedules by date or odometer distance."
          action={<Link to="/vehicles"><Button>Open vehicles</Button></Link>}
        />
      ) : null}
      {rows.data && rows.data.data.length > 0 ? (
        <DataTable
          columns={["Plate", "Service", "Next date", "Next km", "Status"]}
          rows={rows.data.data.map((row) => [
            <Link key={row.id} className={linkClass} to={`/vehicles/${row.vehicleId}`}>{row.plateNumber}</Link>,
            row.serviceType,
            formatDate(row.nextDueDate),
            formatKm(row.nextDueKm),
            <Badge key={`${row.id}-s`} code={row.status.code} label={row.status.label} />,
          ])}
        />
      ) : null}
    </Frame>
  );
}

export function InsuranceListPage() {
  const rows = useQuery({
    queryKey: ["ins-list"],
    queryFn: () => api<ListResponse<{ id: string; plateNumber: string; insurer: string; policyNumber: string; startDate: string; endDate: string; premium: Money; status: Status; vehicleId: string }>>("/insurance/policies?limit=100"),
  });
  return (
    <Frame title="Insurance" exportPath="/insurance/export.xlsx">
      {rows.data?.data.length === 0 ? (
        <EmptyState
          icon={<Shield className="h-6 w-6" aria-hidden="true" />}
          title="Add insurance policies and monitor renewals"
          detail="Open a vehicle to record its insurance policy and receive expiry alerts."
          action={<Link to="/vehicles"><Button>Open vehicles</Button></Link>}
        />
      ) : null}
      {rows.data && rows.data.data.length > 0 ? (
        <DataTable
          columns={["Plate", "Insurer", "Policy", "Start", "Expiry", "Premium", "Status"]}
          rows={rows.data.data.map((row) => [
            <Link key={row.id} className={linkClass} to={`/vehicles/${row.vehicleId}`}>{row.plateNumber}</Link>,
            row.insurer,
            row.policyNumber,
            formatDate(row.startDate),
            formatDate(row.endDate),
            formatSar(row.premium),
            <Badge key={`${row.id}-s`} code={row.status.code} label={row.status.label} />,
          ])}
        />
      ) : rows.isLoading ? <StateMessage>Loading insurance...</StateMessage> : null}
    </Frame>
  );
}

type EmiRow = {
  id: string;
  vehicleName: string;
  plateNumber: string;
  bank: string;
  monthlyAmount: Money;
  balloonAmount: Money;
  remaining: Money;
  nextDue: string | null;
  nextInstallmentId: string | null;
  lastPaidInstallmentId: string | null;
  installmentsLeft: number;
  status: Status;
  vehicleId: string;
};

export function EmiListPage() {
  const client = useQueryClient();
  const rows = useQuery({
    queryKey: ["emi-list"],
    queryFn: () => api<ListResponse<EmiRow>>("/emi/plans?limit=100"),
  });
  const mark = useMutation({
    mutationFn: (input: { id: string; status: "paid" | "unpaid" }) => api(`/emi/installments/${input.id}`, { method: "PATCH", body: { status: input.status } }),
    onSuccess: async () => {
      await client.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey[0];
          return key === "emi-list" || key === "unpaid" || key === "inst" || (typeof key === "string" && key.startsWith("emi-"));
        },
      });
    },
  });
  return (
    <Frame title="EMI" exportPath="/emi/export.xlsx">
      {rows.isLoading ? <StateMessage>Loading EMI plans...</StateMessage> : null}
      {rows.isError ? <StateMessage>Could not load EMI plans.</StateMessage> : null}
      {mark.isError ? <p className="mb-3 text-sm text-status-danger">{mark.error instanceof ApiError ? mark.error.message : "Could not update this EMI."}</p> : null}
      {rows.data?.data.length === 0 ? (
        <EmptyState
          icon={<CircleDollarSign className="h-6 w-6" aria-hidden="true" />}
          title="Add EMI plans and track monthly installments"
          detail="Open a vehicle to set up its financing schedule and payment status."
          action={<Link to="/vehicles"><Button>Open vehicles</Button></Link>}
        />
      ) : null}
      {rows.data && rows.data.data.length > 0 ? (
        <DataTable
          columns={["Vehicle", "Bank", "EMI", "Balloon", "Next due", "Remaining", "Status", "Payment"]}
          rows={rows.data.data.map((row) => [
            <span key={row.id} className="flex flex-col items-start gap-1">
              <Link className={linkClass} to={`/vehicles/${row.vehicleId}?tab=EMI`}>{row.vehicleName || row.plateNumber}</Link>
              {row.vehicleName ? <span className="text-sm text-ink">{row.plateNumber}</span> : null}
              <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                <Link className={linkClass} to={`/vehicles/${row.vehicleId}?tab=EMI`}>Past EMIs</Link>
                <Link className={linkClass} to={`/vehicles/${row.vehicleId}?tab=Istimara`}>Istimara</Link>
                <Link className={linkClass} to={`/vehicles/${row.vehicleId}?tab=Insurance`}>Insurance</Link>
              </span>
            </span>,
            row.bank,
            formatSar(row.monthlyAmount),
            formatSar(row.balloonAmount),
            formatDate(row.nextDue) || "None",
            formatSar(row.remaining),
            <Badge key={`${row.id}-s`} code={row.status.code} label={row.status.label} />,
            <span key={`${row.id}-pay`} className="flex flex-col items-start gap-2">
              {row.nextInstallmentId ? (
                <Button variant="secondary" className="h-8 px-2.5" disabled={mark.isPending} onClick={() => mark.mutate({ id: row.nextInstallmentId as string, status: "paid" })}>
                  {mark.isPending && mark.variables?.id === row.nextInstallmentId ? "Saving..." : "Mark paid"}
                </Button>
              ) : null}
              {row.lastPaidInstallmentId ? (
                <Button variant="secondary" className="h-8 px-2.5" disabled={mark.isPending} onClick={() => mark.mutate({ id: row.lastPaidInstallmentId as string, status: "unpaid" })}>
                  {mark.isPending && mark.variables?.id === row.lastPaidInstallmentId ? "Saving..." : "Mark unpaid"}
                </Button>
              ) : null}
            </span>,
          ])}
        />
      ) : null}
    </Frame>
  );
}

type WaiePreviewRow = {
  rowNumber: number;
  externalRef: string;
  plateNumber: string;
  waieTagId: string;
  vehicleId: string | null;
  vehicleLabel: string;
  date: string;
  liters: number;
  cost: number;
  odometerKm: number;
  station: string;
  fuelGrade: string;
  status: "ready" | "duplicate" | "error";
  reason: string;
};

type WaiePreviewResponse = {
  summary: { total: number; ready: number; duplicates: number; errors: number };
  rows: WaiePreviewRow[];
};

export function FuelListPage() {
  const client = useQueryClient();
  const [importOpen, setImportOpen] = useState(false);
  const [preview, setPreview] = useState<WaiePreviewResponse | null>(null);
  const [importError, setImportError] = useState("");
  const [importDone, setImportDone] = useState("");

  const rows = useQuery({
    queryKey: ["fuel-list"],
    queryFn: () =>
      api<
        ListResponse<{
          id: string;
          plateNumber: string;
          date: string;
          liters: number;
          cost: Money;
          station?: string;
          source?: string;
          approvalStatus: Status;
          vehicleId: string;
        }>
      >("/fuel?limit=100"),
  });

  const previewUpload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api<{ data: WaiePreviewResponse }>("/fuel/import/preview", { method: "POST", form });
    },
    onSuccess: (res) => {
      setImportError("");
      setImportDone("");
      setPreview(res.data);
    },
    onError: (err) => {
      setPreview(null);
      setImportError(err instanceof ApiError ? err.message : "Could not read the WAIE file.");
    },
  });

  const commitImport = useMutation({
    mutationFn: async (readyRows: WaiePreviewRow[]) =>
      api<{ data: { imported: number; skipped: number } }>("/fuel/import/commit", {
        method: "POST",
        body: {
          rows: readyRows.map((r) => ({
            vehicleId: r.vehicleId,
            date: r.date,
            liters: r.liters,
            cost: r.cost,
            odometerKm: r.odometerKm,
            station: r.station,
            fuelGrade: r.fuelGrade,
            externalRef: r.externalRef || undefined,
          })),
        },
      }),
    onSuccess: async (res) => {
      setImportError("");
      setPreview(null);
      setImportDone(
        `Imported ${res.data.imported} fuel ${res.data.imported === 1 ? "entry" : "entries"}${
          res.data.skipped > 0 ? ` (${res.data.skipped} skipped)` : ""
        }.`,
      );
      await client.invalidateQueries({ queryKey: ["fuel-list"] });
    },
    onError: (err) => {
      setImportError(err instanceof ApiError ? err.message : "Could not import WAIE fuel rows.");
    },
  });

  const readyRows = preview?.rows.filter((r) => r.status === "ready") ?? [];

  return (
    <div>
      <PageHeader
        title="Fuel"
        description="Track fleet refueling entries and import Aldrees WAIE Excel or CSV transaction reports."
      >
        <Button
          variant="primary"
          onClick={() => {
            setImportOpen((open) => !open);
            setImportError("");
            setImportDone("");
          }}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          {importOpen ? "Close WAIE import" : "Import WAIE Excel/CSV"}
        </Button>
        <Button variant="secondary" onClick={() => void download("/fuel/export.xlsx", "fuel.xlsx")}>
          Export Excel
        </Button>
      </PageHeader>

      {importDone ? (
        <div className="mb-4 rounded-lg border border-status-ok/30 bg-status-ok-bg px-4 py-3 text-sm font-medium text-status-ok">
          {importDone}
        </div>
      ) : null}

      {importOpen ? (
        <Panel className="mb-5 space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">Import Aldrees WAIE Fuel Report</h2>
              <p className="mt-1 text-sm text-muted">
                Upload an .xlsx or .csv export from WAIE. Vehicles match automatically by Plate Number or WAIE Tag ID, and duplicate transactions are skipped.
              </p>
            </div>
            <Button
              variant="secondary"
              className="h-9 text-xs"
              onClick={() => void download("/fuel/import/template", "waie-fuel-template.xlsx")}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download template
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-dashed border-brand-mid bg-brand-soft/50 px-4 text-sm font-medium text-brand hover:bg-brand-soft">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {previewUpload.isPending ? "Reading file..." : "Choose WAIE .xlsx or .csv file"}
              <input
                type="file"
                accept=".xlsx,.csv"
                className="sr-only"
                disabled={previewUpload.isPending}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) previewUpload.mutate(file);
                  event.target.value = "";
                }}
              />
            </label>
          </div>

          {importError ? <p className="text-sm text-status-danger">{importError}</p> : null}

          {preview ? (
            <div className="space-y-3 border-t border-line pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  <span className="rounded-md bg-canvas px-2.5 py-1 text-ink">Total: {preview.summary.total}</span>
                  <span className="rounded-md bg-status-ok-bg px-2.5 py-1 text-status-ok">Ready: {preview.summary.ready}</span>
                  <span className="rounded-md bg-status-warn-bg px-2.5 py-1 text-status-warn">Duplicates: {preview.summary.duplicates}</span>
                  <span className="rounded-md bg-status-danger-bg px-2.5 py-1 text-status-danger">Errors: {preview.summary.errors}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" className="h-9" onClick={() => setPreview(null)}>
                    Clear
                  </Button>
                  <Button
                    className="h-9"
                    disabled={readyRows.length === 0 || commitImport.isPending}
                    onClick={() => commitImport.mutate(readyRows)}
                  >
                    {commitImport.isPending ? "Importing..." : `Import ${readyRows.length} ${readyRows.length === 1 ? "row" : "rows"}`}
                  </Button>
                </div>
              </div>

              <DataTable
                columns={["Row", "Plate / Vehicle", "Date", "Liters", "Cost", "Station", "Status"]}
                rows={preview.rows.slice(0, 100).map((r) => [
                  String(r.rowNumber),
                  r.vehicleLabel ? `${r.plateNumber} (${r.vehicleLabel})` : r.plateNumber || "-",
                  r.date ? formatDate(r.date) : "-",
                  String(r.liters),
                  formatSar({ halalas: Math.round(r.cost * 100) }),
                  r.station || "-",
                  <span key={`st-${r.rowNumber}`} className="inline-flex flex-col gap-0.5">
                    <Badge
                      code={r.status === "ready" ? "valid" : r.status === "duplicate" ? "expiring_soon" : "expired"}
                      label={r.status === "ready" ? "Ready" : r.status === "duplicate" ? "Duplicate" : "Error"}
                    />
                    {r.reason ? <span className="text-[11px] text-muted">{r.reason}</span> : null}
                  </span>,
                ])}
              />
              {preview.rows.length > 100 ? (
                <p className="text-xs text-muted">Showing first 100 of {preview.rows.length} rows in preview. All {readyRows.length} ready rows will be imported.</p>
              ) : null}
            </div>
          ) : null}
        </Panel>
      ) : null}

      {rows.data?.data.length === 0 ? (
        <EmptyState
          icon={<Fuel className="h-6 w-6" aria-hidden="true" />}
          title="Log fuel fills and monitor consumption"
          detail="Import an Aldrees WAIE Excel/CSV report above, or log fills from vehicle pages and the driver portal."
          action={<Link to="/vehicles"><Button>Open vehicles</Button></Link>}
        />
      ) : null}
      {rows.data && rows.data.data.length > 0 ? (
        <DataTable
          columns={["Plate", "Date", "Liters", "Cost", "Station", "Source", "Approval"]}
          rows={rows.data.data.map((row) => [
            <Link key={row.id} className={linkClass} to={`/vehicles/${row.vehicleId}`}>{row.plateNumber}</Link>,
            formatDate(row.date),
            String(row.liters),
            formatSar(row.cost),
            row.station || "-",
            <Badge
              key={`${row.id}-src`}
              code={row.source === "waie_import" || row.source === "waie_api" ? "valid" : "muted"}
              label={row.source === "waie_import" ? "WAIE" : row.source === "waie_api" ? "WAIE API" : "Manual"}
            />,
            row.approvalStatus.label,
          ])}
        />
      ) : rows.isLoading ? <StateMessage>Loading fuel logs...</StateMessage> : null}
    </div>
  );
}

export function ViolationListPage() {
  const rows = useQuery({
    queryKey: ["vio-list"],
    queryFn: () => api<ListResponse<{ id: string; plateNumber: string; number: string; date: string; amount: Money; status: Status; vehicleId: string }>>("/violations?limit=100"),
  });
  return (
    <Frame title="Violations" exportPath="/violations/export.xlsx">
      {rows.data?.data.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="h-6 w-6" aria-hidden="true" />}
          title="Record traffic violations and track payments"
          detail="Open a vehicle to log Saher or traffic violations and attach receipts."
          action={<Link to="/vehicles"><Button>Open vehicles</Button></Link>}
        />
      ) : null}
      {rows.data && rows.data.data.length > 0 ? (
        <DataTable
          columns={["Plate", "Number", "Date", "Amount", "Status"]}
          rows={rows.data.data.map((row) => [
            <Link key={row.id} className={linkClass} to={`/vehicles/${row.vehicleId}`}>{row.plateNumber}</Link>,
            row.number,
            formatDate(row.date),
            formatSar(row.amount),
            <Badge key={`${row.id}-s`} code={row.status.code} label={row.status.label} />,
          ])}
        />
      ) : rows.isLoading ? <StateMessage>Loading violations...</StateMessage> : null}
    </Frame>
  );
}

export function TripListPage() {
  const rows = useQuery({
    queryKey: ["trip-list"],
    queryFn: () => api<ListResponse<{ id: string; plateNumber: string; date: string; startLocation: string; endLocation: string; distanceKm: number; vehicleId: string }>>("/trips?limit=100"),
  });
  return (
    <Frame title="Trips" exportPath="/trips/export.xlsx">
      {rows.data?.data.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" aria-hidden="true" />}
          title="Log vehicle trips and track distances"
          detail="Trips recorded by drivers or added on a vehicle will show up here."
          action={<Link to="/vehicles"><Button>Open vehicles</Button></Link>}
        />
      ) : null}
      {rows.data && rows.data.data.length > 0 ? (
        <DataTable
          columns={["Plate", "Date", "From", "To", "Distance"]}
          rows={rows.data.data.map((row) => [
            <Link key={row.id} className={linkClass} to={`/vehicles/${row.vehicleId}`}>{row.plateNumber}</Link>,
            formatDate(row.date),
            row.startLocation,
            row.endLocation,
            formatKm(row.distanceKm),
          ])}
        />
      ) : rows.isLoading ? <StateMessage>Loading trips...</StateMessage> : null}
    </Frame>
  );
}

export function ExpenseListPage() {
  const rows = useQuery({
    queryKey: ["exp-list"],
    queryFn: () => api<ListResponse<{ id: string; plateNumber: string; date: string; category: Status; amount: Money; vehicleId: string }>>("/expenses?limit=100"),
  });
  return (
    <Frame title="Expenses" exportPath="/expenses/export.xlsx">
      {rows.data?.data.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" aria-hidden="true" />}
          title="Track vehicle expenses in one place"
          detail="Open a vehicle to record tolls, washes, repairs, and other operating costs."
          action={<Link to="/vehicles"><Button>Open vehicles</Button></Link>}
        />
      ) : null}
      {rows.data && rows.data.data.length > 0 ? (
        <DataTable
          columns={["Plate", "Date", "Category", "Amount"]}
          rows={rows.data.data.map((row) => [
            <Link key={row.id} className={linkClass} to={`/vehicles/${row.vehicleId}`}>{row.plateNumber}</Link>,
            formatDate(row.date),
            row.category.label,
            formatSar(row.amount),
          ])}
        />
      ) : rows.isLoading ? <StateMessage>Loading expenses...</StateMessage> : null}
    </Frame>
  );
}
