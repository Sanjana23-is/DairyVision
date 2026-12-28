import React, { useState, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  X,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  BulkObservationItem,
  BulkObservationResponse,
  uploadBulkObservations,
} from "@/services/observation";
import { useLanguage } from "@/context/LanguageContext";

type ParsedRow = {
  rowNumber: number;
  raw: Record<string, string>;
  item?: BulkObservationItem;
  clientError?: string;
  invalidHealth?: boolean;
};

const HEALTH_OPTIONS: Array<{ value: string; hintKey: string; fallback: string }> = [
  { value: "normal", hintKey: "bulk.health_normal", fallback: "Healthy" },
  { value: "fever", hintKey: "bulk.health_fever", fallback: "High temp" },
  { value: "mastitis", hintKey: "bulk.health_mastitis", fallback: "Udder issue" },
  { value: "lameness", hintKey: "bulk.health_lameness", fallback: "Leg issue" },
  { value: "respiratory", hintKey: "bulk.health_respiratory", fallback: "Coughing" },
  { value: "digestive", hintKey: "bulk.health_digestive", fallback: "Stomach / bloat" },
  { value: "other", hintKey: "bulk.health_other", fallback: "Other problem" },
];

const VALID_HEALTH_CONDITIONS_LIST = HEALTH_OPTIONS.map((o) => o.value);

const VALID_HEALTH_CONDITIONS = new Set<string>(VALID_HEALTH_CONDITIONS_LIST);

const CSV_FIELD_GUIDE: Array<{
  labelKey: string;
  labelFallback: string;
  field: string;
  required?: boolean;
  hintKey: string;
  hintFallback: string;
}> = [
  {
    labelKey: "bulk.col_tag_label",
    labelFallback: "Cow Tag",
    field: "tag_id",
    required: true,
    hintKey: "bulk.col_tag_hint",
    hintFallback: "Must match a cow tag already added in this farm (e.g. 1 or TAG-101)",
  },
  {
    labelKey: "bulk.col_date_label",
    labelFallback: "Date",
    field: "observation_date",
    hintKey: "bulk.col_date_hint",
    hintFallback: "Format: YYYY-MM-DD (leave blank for today)",
  },
  {
    labelKey: "bulk.col_milk_label",
    labelFallback: "Milk (Liters)",
    field: "milk_produced_liters",
    hintKey: "bulk.col_milk_hint",
    hintFallback: "Total milk for the day, e.g. 22.5",
  },
  {
    labelKey: "bulk.col_feed_label",
    labelFallback: "Feed (kg)",
    field: "feed_quantity_kg",
    hintKey: "bulk.col_feed_hint",
    hintFallback: "Total feed given, e.g. 24",
  },
  {
    labelKey: "bulk.col_bcs_label",
    labelFallback: "Body Score",
    field: "body_condition_score",
    hintKey: "bulk.col_bcs_hint",
    hintFallback: "Rate from 1 to 5, e.g. 3.5",
  },
  {
    labelKey: "bulk.col_temp_label",
    labelFallback: "Temperature (°C)",
    field: "body_temperature_c",
    hintKey: "bulk.col_temp_hint",
    hintFallback: "Body temperature, e.g. 38.6",
  },
  {
    labelKey: "bulk.col_notes_label",
    labelFallback: "Notes",
    field: "notes",
    hintKey: "bulk.col_notes_hint",
    hintFallback: "Any extra details you want to save",
  },
];

export default function BulkUploadModal({
  open,
  farmId,
  cows,
  onClose,
  onSuccess,
}: {
  open: boolean;
  farmId: string;
  cows: Array<{ id: string; tag_id?: string; name?: string }>;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { t } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState<boolean>(false);
  const [result, setResult] = useState<BulkObservationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showFieldGuide, setShowFieldGuide] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open || typeof document === "undefined") return null;

  const validCowTags = new Set(
    cows.map((c) => (c.tag_id || "").trim().toLowerCase()).filter(Boolean)
  );

  const buildParsedRowData = (raw: Record<string, string>) => {
    const tag_id = raw["tag_id"] || "";
    const obs_date = raw["observation_date"] || undefined;
    const milkStr = raw["milk_produced_liters"];
    const feedStr = raw["feed_quantity_kg"];
    const bcsStr = raw["body_condition_score"];
    const tempStr = raw["body_temperature_c"];
    const health = (raw["health_condition"] || "normal").trim().toLowerCase();
    const notes = raw["notes"] || undefined;

    let clientError: string | undefined = undefined;
    let invalidHealth = false;

    if (!tag_id) {
      clientError = t("bulk.err_tag_missing", "Cow tag is missing");
    } else if (validCowTags.size > 0 && !validCowTags.has(tag_id.toLowerCase())) {
      clientError = `${t("bulk.err_tag_not_found", "No cow found with tag")} '${tag_id}'`;
    } else if (milkStr !== undefined && milkStr !== "" && (isNaN(Number(milkStr)) || Number(milkStr) < 0)) {
      clientError = t("bulk.err_milk_neg", "Milk must be 0 or more");
    } else if (feedStr !== undefined && feedStr !== "" && (isNaN(Number(feedStr)) || Number(feedStr) < 0)) {
      clientError = t("bulk.err_feed_neg", "Feed must be 0 or more");
    } else if (bcsStr !== undefined && bcsStr !== "" && (isNaN(Number(bcsStr)) || Number(bcsStr) < 1.0 || Number(bcsStr) > 5.0)) {
      clientError = t("bulk.err_bcs_range", "Body score must be from 1 to 5");
    } else if (tempStr !== undefined && tempStr !== "" && (isNaN(Number(tempStr)) || Number(tempStr) <= 0)) {
      clientError = t("bulk.err_temp_pos", "Temperature must be above 0");
    } else if (health && !VALID_HEALTH_CONDITIONS.has(health)) {
      invalidHealth = true;
      clientError = `${t("bulk.err_health_invalid", "Invalid health value. Pick one from the dropdown.")} ('${health}')`;
    }

    const item: BulkObservationItem = {
      tag_id,
      observation_date: obs_date || undefined,
      milk_produced_liters: milkStr !== undefined && milkStr !== "" ? Number(milkStr) : undefined,
      feed_quantity_kg: feedStr !== undefined && feedStr !== "" ? Number(feedStr) : undefined,
      body_condition_score: bcsStr !== undefined && bcsStr !== "" ? Number(bcsStr) : undefined,
      body_temperature_c: tempStr !== undefined && tempStr !== "" ? Number(tempStr) : undefined,
      health_condition: health || "normal",
      notes: notes || undefined,
    };

    return { item, clientError, invalidHealth };
  };

  const handleHealthChange = (rowNumber: number, newHealth: string) => {
    setParsedRows((prev) =>
      prev.map((row) => {
        if (row.rowNumber !== rowNumber) return row;
        const updatedRaw = { ...row.raw, health_condition: newHealth };
        const { item, clientError, invalidHealth } = buildParsedRowData(updatedRaw);
        return { ...row, raw: updatedRaw, item, clientError, invalidHealth };
      })
    );
  };

  const handleDownloadTemplate = () => {
    const csvContent =
      "tag_id,observation_date,milk_produced_liters,feed_quantity_kg,body_condition_score,body_temperature_c,health_condition,notes\n" +
      "TAG-101,2026-08-31,22.5,24.0,3.5,38.6,normal,Healthy morning milking\n" +
      "TAG-102,2026-08-31,14.2,18.5,3.2,40.1,fever,High temperature - health options: normal | fever | mastitis | lameness | respiratory | digestive | other\n" +
      "TAG-103,2026-08-31,11.8,19.0,3.0,39.4,mastitis,Udder swelling observed\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "dairyvision_observations_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const parseCSVText = (text: string) => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      setError(t("bulk.err_empty", "CSV file is empty."));
      setParsedRows([]);
      return;
    }

    const headers = lines[0]
      .split(",")
      .map((h) => h.trim().toLowerCase().replace(/^["']|["']$/g, ""));

    if (!headers.includes("tag_id")) {
      setError(t("bulk.err_missing_tag_col", "Missing required column: 'tag_id' header is required."));
      setParsedRows([]);
      return;
    }

    const rows: ParsedRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;

      // Simple CSV split (handles quotes basic)
      const values = line.split(",").map((v) => v.trim().replace(/^["']|["']$/g, ""));
      const raw: Record<string, string> = {};
      headers.forEach((h, idx) => {
        raw[h] = values[idx] !== undefined ? values[idx] : "";
      });

      const { item, clientError, invalidHealth } = buildParsedRowData(raw);

      rows.push({
        rowNumber: i + 1,
        raw,
        item,
        clientError,
        invalidHealth,
      });
    }

    setError(null);
    setParsedRows(rows);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    setFile(selected);
    setResult(null);
    setError(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      parseCSVText(text);
    };
    reader.readAsText(selected);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0];
    if (!dropped) return;

    setFile(dropped);
    setResult(null);
    setError(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      parseCSVText(text);
    };
    reader.readAsText(dropped);
  };

  const handleImport = async () => {
    const validItems = parsedRows.filter((r) => !r.clientError && r.item).map((r) => r.item!);
    if (validItems.length === 0) {
      setError(t("bulk.err_no_valid", "No valid rows to import."));
      return;
    }

    setImporting(true);
    setError(null);

    try {
      const res = await uploadBulkObservations(farmId, validItems);
      setResult(res);
      if (res.imported_count > 0) {
        onSuccess();
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || err?.message || t("bulk.err_failed", "Bulk import failed"));
    } finally {
      setImporting(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setParsedRows([]);
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const validRowsCount = parsedRows.filter((r) => !r.clientError).length;
  const invalidRowsCount = parsedRows.filter((r) => !!r.clientError).length;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 sm:p-6 animate-in fade-in">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-5 sm:p-6 shadow-xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 font-bold">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">{t("bulk.title", "Bulk Import Observations")}</h3>
              <p className="text-xs text-slate-500">{t("bulk.subtitle", "Upload a CSV file to add daily records for many cows at once.")}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t("farm.cancel", "Cancel")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Global Error Notice */}
        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800">
            <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* State 1: Final Import Result Summary */}
        {result ? (
          <div className="space-y-5">
            <div
              className={`rounded-2xl border p-5 space-y-2 ${
                result.imported_count > 0 ? "border-emerald-200 bg-emerald-50/70" : "border-rose-200 bg-rose-50/70"
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {result.imported_count > 0 ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                )}
                <span>
                  {t("bulk.import_completed", "Import Completed")}: {result.imported_count} {t("bulk.imported", "imported")}, {result.failed_count} {t("bulk.failed", "failed")}
                  {result.duplicate_count > 0 ? ` (${result.duplicate_count} ${t("bulk.duplicates_skipped", "duplicates skipped")})` : ""}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {result.total_rows} — {t("bulk.processed_desc", "Processed rows. Successfully logged observations have been added and checked for heat stress and anomalies.")}
              </p>
            </div>

            {/* Error Table if any failures */}
            {result.errors.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  {t("bulk.exception_log", "Import Exception Log")} ({result.errors.length} {t("bulk.rows_failed", "rows failed")})
                </h4>
                <div className="max-h-56 overflow-y-auto rounded-2xl border border-rose-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-rose-50 border-b border-rose-100 text-rose-900 font-bold">
                      <tr>
                        <th className="p-2.5">{t("bulk.csv_row", "CSV Row")}</th>
                        <th className="p-2.5">{t("bulk.col_tag", "Tag ID")}</th>
                        <th className="p-2.5">{t("bulk.failure_reason", "Failure Reason")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rose-100">
                      {result.errors.map((err, idx) => (
                        <tr key={idx} className="hover:bg-rose-50/50">
                          <td className="p-2.5 font-bold text-slate-700">#{err.row}</td>
                          <td className="p-2.5 font-semibold text-slate-900">{err.tag_id || "—"}</td>
                          <td className="p-2.5 text-rose-700 font-medium">{err.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
              <button
                onClick={handleReset}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {t("bulk.upload_another", "Upload Another File")}
              </button>
              <button
                onClick={onClose}
                className="rounded-2xl bg-sky-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-800 shadow-sm"
              >
                {t("bulk.done_view", "Done & View Observations")}
              </button>
            </div>
          </div>
        ) : (
          /* State 2: Upload & Preview State */
          <div className="space-y-6">
            {/* Simple Guide & Sample Bar */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t("bulk.intro", "Download the sample file, fill in your cows' details, and upload it below.")}{" "}
                  <span className="text-slate-500">{t("bulk.only_tag_required", "Only the cow tag is required.")}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowFieldGuide((prev) => !prev)}
                    aria-expanded={showFieldGuide}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                  >
                    <Info className="h-3.5 w-3.5 text-sky-600" />
                    {t("bulk.how_to_fill", "How to fill it")}
                    {showFieldGuide ? (
                      <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 transition"
                  >
                    <Download className="h-3.5 w-3.5 text-sky-600" />
                    {t("bulk.download_sample", "Download Sample")}
                  </button>
                </div>
              </div>

              {showFieldGuide && (
                <div className="border-t border-slate-200 bg-white p-4 space-y-3">
                  <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-3 space-y-2">
                    <p className="text-xs font-bold text-slate-800">
                      {t("bulk.health_heading", "What to write for Health")}{" "}
                      <span className="font-mono text-[11px] font-normal text-slate-500">(health_condition)</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {HEALTH_OPTIONS.map((opt) => (
                        <span
                          key={opt.value}
                          className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-white px-2.5 py-1 text-[11px]"
                        >
                          <span className="font-bold text-sky-900">{opt.value}</span>
                          <span className="text-slate-400">—</span>
                          <span className="text-slate-600">{t(opt.hintKey, opt.fallback)}</span>
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {t("bulk.health_blank_hint", "Leave blank if the cow is healthy (it will save as normal).")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-800 mb-2">
                      {t("bulk.other_columns", "Other columns (all optional except Cow Tag)")}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {CSV_FIELD_GUIDE.map((col) => (
                        <div
                          key={col.field}
                          className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                        >
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-800">
                              {t(col.labelKey, col.labelFallback)}
                            </span>
                            <code className="text-[10px] text-slate-400 font-mono">{col.field}</code>
                            {col.required && (
                              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                {t("bulk.required", "Required")}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {t(col.hintKey, col.hintFallback)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drag & Drop Upload Zone */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-sky-200 bg-sky-50/40 p-8 text-center cursor-pointer transition hover:border-sky-400 hover:bg-sky-50"
            >
              <Upload className="h-8 w-8 text-sky-600 mb-2" />
              <p className="text-sm font-bold text-slate-800">
                {file ? file.name : t("bulk.drop_title", "Click or Drag & Drop CSV file here")}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {file ? `${(file.size / 1024).toFixed(1)} KB` : t("bulk.drop_subtitle", "Select a valid .csv file with herd records")}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {/* Parse Preview Grid */}
            {parsedRows.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="text-slate-800">
                      {t("bulk.preview_title", "Preview Parsed Rows")} ({parsedRows.length} {t("bulk.total", "total")}):
                    </span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800 font-extrabold">
                      {validRowsCount} {t("bulk.valid", "Valid")}
                    </span>
                    {invalidRowsCount > 0 && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-800 font-extrabold">
                        {invalidRowsCount} {t("bulk.invalid", "Invalid")}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={handleReset}
                    className="text-xs text-slate-500 hover:text-slate-800 font-semibold"
                  >
                    {t("bulk.clear_file", "Clear File")}
                  </button>
                </div>

                <div className="max-h-60 overflow-auto rounded-2xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <tr>
                        <th className="p-2.5">{t("bulk.col_row", "Row")}</th>
                        <th className="p-2.5">{t("bulk.col_tag", "Tag ID")}</th>
                        <th className="p-2.5">{t("bulk.col_date", "Date")}</th>
                        <th className="p-2.5">{t("bulk.col_milk", "Milk (L)")}</th>
                        <th className="p-2.5">{t("bulk.col_feed", "Feed (kg)")}</th>
                        <th className="p-2.5">{t("bulk.col_health", "Health")}</th>
                        <th className="p-2.5">{t("bulk.col_status", "Status")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.map((row) => (
                        <tr
                          key={row.rowNumber}
                          className={row.clientError ? "bg-rose-50/60" : "hover:bg-slate-50"}
                        >
                          <td className="p-2.5 font-bold text-slate-500">#{row.rowNumber}</td>
                          <td className="p-2.5 font-bold text-slate-900">{row.item?.tag_id || row.raw["tag_id"]}</td>
                          <td className="p-2.5 text-slate-600">{row.item?.observation_date || t("bulk.today", "Today")}</td>
                          <td className="p-2.5 text-slate-700 font-medium">
                            {row.item?.milk_produced_liters != null ? `${row.item.milk_produced_liters} L` : "-"}
                          </td>
                          <td className="p-2.5 text-slate-700 font-medium">
                            {row.item?.feed_quantity_kg != null ? `${row.item.feed_quantity_kg} kg` : "-"}
                          </td>
                          <td className="p-2.5 text-slate-700 capitalize">
                            {row.invalidHealth ? (
                              <select
                                value={row.item?.health_condition || ""}
                                onChange={(e) => handleHealthChange(row.rowNumber, e.target.value)}
                                aria-label={t("bulk.col_health", "Health")}
                                className="rounded-lg border border-rose-300 bg-white px-2 py-1 text-xs font-semibold text-rose-800 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                              >
                                <option value={row.item?.health_condition || ""} disabled>
                                  {row.item?.health_condition || "invalid"} ({t("bulk.invalid", "Invalid")})
                                </option>
                                {HEALTH_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value} className="text-slate-900">
                                    {opt.value} ({t(opt.hintKey, opt.fallback)})
                                  </option>
                                ))}
                              </select>
                            ) : (
                              (() => {
                                const val = row.item?.health_condition || "normal";
                                const match = HEALTH_OPTIONS.find((o) => o.value === val);
                                return match ? t(match.hintKey, match.fallback) : val;
                              })()
                            )}
                          </td>
                          <td className="p-2.5">
                            {row.clientError ? (
                              <span className="flex items-start gap-1 text-[11px] font-bold text-rose-700">
                                <XCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                <span>{row.clientError}</span>
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {t("bulk.valid", "Valid")}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={importing}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {t("farm.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={importing || validRowsCount === 0}
                className="rounded-2xl bg-sky-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
              >
                {importing ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    {t("bulk.importing", "Importing Records…")}
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="h-4 w-4" />
                    {t("bulk.import_btn", "Import Observations")} ({validRowsCount})
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
