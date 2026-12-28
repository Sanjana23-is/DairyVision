import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router-dom";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import {
  fetchAnomalySummary,
  fetchAnomalies,
  triggerAnomalyScan,
  resolveAnomaly,
  type AnomalyRecord,
} from "@/services/anomaly";
import { fetchCows } from "@/services/cow";
import { useLanguage } from "@/context/LanguageContext";
import { formatLocalizedDate, translateAnomalyTag, translateCowName } from "@/utils/localize";

export default function AnomalyDetectionPage() {
  const { currentFarmId } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  const [severityFilter, setSeverityFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("unresolved");
  const [search, setSearch] = useState<string>("");
  const [selectedRecord, setSelectedRecord] = useState<AnomalyRecord | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const filters = useMemo(() => {
    return {
      farm_id: currentFarmId || undefined,
      severity: severityFilter !== "All" ? severityFilter : undefined,
      resolved:
        statusFilter === "all"
          ? undefined
          : statusFilter === "resolved"
          ? true
          : false,
      search: search || undefined,
    };
  }, [currentFarmId, severityFilter, statusFilter, search]);

  const { data: summaryData, isLoading: isSummaryLoading } = useQuery({
    queryKey: ["anomalySummary", currentFarmId],
    queryFn: () => fetchAnomalySummary(currentFarmId || undefined),
    staleTime: 1000 * 30,
  });

  const { data: cows = [] } = useQuery({
    queryKey: ["cows", currentFarmId],
    queryFn: () => fetchCows(currentFarmId || undefined),
    staleTime: 1000 * 60,
  });

  const cowNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of cows) {
      map[c.id] = c.name || c.tag_id || "Unknown cow";
    }
    return map;
  }, [cows]);


  const {
    data: anomalies = [],
    isLoading: isTableLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["anomalies", filters, currentFarmId],
    queryFn: () => fetchAnomalies(filters),
    staleTime: 1000 * 30,
  });

  const scanMutation = useMutation({
    mutationFn: () => triggerAnomalyScan(currentFarmId || undefined),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["anomalySummary"] });
      qc.invalidateQueries({ queryKey: ["anomalies"] });
      setToast({
        type: "success",
        message: t("anomaly.scan_done", "Herd scan completed! Evaluated {count} observations.", { count: res.scanned_observations }),
      });
    },
    onError: (err: any) => {
      setToast({
        type: "error",
        message: err?.message || t("anomaly.scan_err", "Failed to trigger anomaly scan."),
      });
    },
  });

  const resolveMutation = useMutation({
    mutationFn: (id: string) => resolveAnomaly(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["anomalySummary"] });
      qc.invalidateQueries({ queryKey: ["anomalies"] });
      setToast({
        type: "success",
        message: t("anomaly.resolve_done", "Anomaly marked as resolved."),
      });
      setSelectedRecord(null);
    },
    onError: (err: any) => {
      setToast({
        type: "error",
        message: err?.message || t("anomaly.resolve_err", "Failed to resolve anomaly."),
      });
    },
  });

  const summary = summaryData?.summary || {
    total_scanned: 0,
    normal: 0,
    warning: 0,
    critical: 0,
    unresolved_anomalies: 0,
  };

  const topCows = summaryData?.top_anomalous_cows || [];

  function getCowDisplayName(cowId: string): string {
    if (cowNameById[cowId]) return translateCowName(cowNameById[cowId], language);
    return `${translateCowName("Cow", language)} ${cowId.slice(0, 8)}`;
  }

  function formatDate(isoString: string): string {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return isoString;
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-[#F4F4F5]">
              {t("anomaly.title", "Herd Anomaly Detection")}
            </h2>
            <p className="text-sm text-slate-500 dark:text-[#A1A1AA]">
              {t("anomaly.subtitle", "AI & behavioral outlier monitoring for milk yield, feed intake, and heat stress.")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => scanMutation.mutate()}
            disabled={scanMutation.isPending}
            className="inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
          >
            {scanMutation.isPending ? t("anomaly.scanning", "Scanning Herd...") : `🔍 ${t("anomaly.run_scan", "Run Anomaly Scan")}`}
          </button>
        </div>

        {toast ? (
          <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-4 shadow-sm flex items-center justify-between">
            <span
              className={`text-sm ${
                toast.type === "success" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"
              }`}
            >
              {toast.message}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs text-slate-500 dark:text-[#A1A1AA] underline"
            >
              {t("common.dismiss", "Dismiss")}
            </button>
          </div>
        ) : null}

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-5 shadow-sm">
            <div className="text-xs font-medium text-slate-500 dark:text-[#A1A1AA]">{t("anomaly.scanned_cows", "Scanned Cows")}</div>
            <div className="mt-2 text-3xl font-bold text-slate-900 dark:text-[#F4F4F5]">
              {isSummaryLoading ? "…" : summary.total_scanned}
            </div>
            <p className="mt-1 text-xs text-slate-400 dark:text-[#A1A1AA]/70">{t("anomaly.total_baseline", "Total herd baseline")}</p>
          </div>

          <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-500/[0.08] p-5 shadow-sm">
            <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300">{t("anomaly.normal_patterns", "Normal Patterns")}</div>
            <div className="mt-2 text-3xl font-bold text-emerald-950 dark:text-emerald-200">
              {isSummaryLoading ? "…" : summary.normal}
            </div>
            <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">{t("anomaly.expected_behavior", "Expected baseline behavior")}</p>
          </div>

          <div className="rounded-2xl border border-amber-100 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20 p-5 shadow-sm">
            <div className="text-xs font-medium text-amber-800 dark:text-amber-300">{t("anomaly.warnings", "Anomaly Warnings")}</div>
            <div className="mt-2 text-3xl font-bold text-amber-950 dark:text-amber-200">
              {isSummaryLoading ? "…" : summary.warning}
            </div>
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">{t("anomaly.moderate_outliers", "Moderate behavioral outliers")}</p>
          </div>

          <div className="rounded-2xl border border-rose-100 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/20 p-5 shadow-sm">
            <div className="text-xs font-medium text-rose-800 dark:text-rose-300">{t("anomaly.critical", "Critical Anomalies")}</div>
            <div className="mt-2 text-3xl font-bold text-rose-950 dark:text-rose-200">
              {isSummaryLoading ? "…" : summary.critical}
            </div>
            <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">{t("anomaly.high_deviation", "High deviation outliers")}</p>
          </div>
        </div>

        {/* Top Anomalous Cows Section */}
        <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F4F5]">
                {t("anomaly.top_cows", "Top Anomalous Cows")}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">
                {t("anomaly.top_cows_subtitle", "Cows showing significant productivity or heat stress deviations")}
              </p>
            </div>
            <Link to="/cows" className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline">
              {t("health.view_herd", "View Herd →")}
            </Link>
          </div>

          {topCows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-[#27272A] p-6 text-center text-slate-500 dark:text-[#A1A1AA]">
              <p className="text-sm font-medium">🌾 {t("anomaly.no_anomalies", "No anomalies detected!")}</p>
              <p className="text-xs text-slate-400 dark:text-[#A1A1AA]/70 mt-1">
                {t("anomaly.all_normal", "All cow productivity and behavior patterns match normal expectations.")}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topCows.map((c) => {
                const scorePct = Math.round(c.anomaly_score * 100);
                const isCritical = c.severity === "Critical";
                return (
                  <div
                    key={c.cow_id}
                    onClick={() => navigate("/cows")}
                    className="cursor-pointer rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/50 dark:bg-[#1B1D20] p-4 transition-all hover:border-sky-300 dark:hover:border-sky-600 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-[#F4F4F5]">
                        🐄 {translateCowName(c.cow_name, language)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          isCritical
                            ? "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"
                            : "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                        }`}
                      >
                        {c.severity}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#A1A1AA]">
                        <span>{t("anomaly.risk_score_label", "Anomaly Risk Score")}</span>
                        <span className="font-bold text-slate-800 dark:text-[#F4F4F5]">{scorePct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#151719]">
                        <div
                          className={`h-full ${
                            isCritical ? "bg-rose-500" : "bg-amber-500"
                          }`}
                          style={{ width: `${Math.max(5, scorePct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {c.issue_tags.map((tg) => (
                        <span
                          key={tg}
                          className="rounded-lg bg-white dark:bg-[#151719] px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-[#A1A1AA] border border-slate-200 dark:border-[#27272A] shadow-2xs"
                        >
                          {translateAnomalyTag(tg, language)}
                        </span>
                      ))}
                    </div>

                    {c.last_observed_date ? (
                      <div className="mt-3 text-xs text-slate-400 dark:text-[#A1A1AA]/60">
                        {t("anomaly.last_observed", "Last observed: {date}", { date: formatLocalizedDate(c.last_observed_date, language) })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Filters & Anomaly Records Table */}
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-[#F4F4F5]">
              {t("anomaly.recent", "Recent Anomaly Detections")}
            </h3>
            <div className="flex flex-wrap gap-2">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-700 dark:text-[#F4F4F5] shadow-sm"
              >
                {["All", "Normal", "Warning", "Critical"].map((s) => (
                  <option key={s} value={s}>
                    {t("anomaly.severity_prefix", "Severity: {level}", { level: t(`anomaly.sev_${s.toLowerCase()}`, s) })}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-700 dark:text-[#F4F4F5] shadow-sm"
              >
                <option value="unresolved">{t("anomaly.filter_active", "Active Anomalies")}</option>
                <option value="resolved">{t("anomaly.filter_resolved", "Resolved Anomalies")}</option>
                <option value="all">{t("anomaly.filter_all", "All Statuses")}</option>
              </select>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("action.search", "Search...")}
                className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-700 dark:text-[#F4F4F5] placeholder-slate-400 dark:placeholder-slate-500 shadow-sm"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] shadow-sm">
            {isTableLoading ? (
              <div className="p-8 text-center text-slate-500 dark:text-[#A1A1AA]">{t("anomaly.loading", "Loading anomalies...")}</div>
            ) : isError ? (
              <div className="p-6 text-rose-700 dark:text-rose-300">
                {t("anomaly.load_error", "Error loading anomalies: {msg}", { msg: (error as any)?.message ?? "" })}
              </div>
            ) : anomalies.length === 0 ? (
              <div className="p-8 text-center text-slate-600 dark:text-[#A1A1AA]">
                <p className="text-base font-medium">🌾 {t("anomaly.no_anomalies", "No anomalies detected!")}</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-[#A1A1AA]/80">
                  {t("anomaly.all_normal", "All cow productivity and behavior patterns match normal expectations.")}
                </p>
              </div>
            ) : (
              <table className="w-full table-auto">
                <thead className="bg-slate-50 dark:bg-[#1B1D20] text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#A1A1AA]">
                  <tr>
                    <th className="px-4 py-3.5">{t("anomaly.col_cow", "Cow")}</th>
                    <th className="px-4 py-3.5">{t("anomaly.col_severity", "Severity")}</th>
                    <th className="px-4 py-3.5">{t("anomaly.col_risk_score", "Risk Score")}</th>
                    <th className="px-4 py-3.5">{t("anomaly.col_issue_tags", "Issue Tags")}</th>
                    <th className="px-4 py-3.5">{t("anomaly.col_date", "Detected Date")}</th>
                    <th className="px-4 py-3.5">{t("anomaly.col_status", "Status")}</th>
                    <th className="px-4 py-3.5">{t("anomaly.col_actions", "Actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#27272A] text-sm text-slate-700 dark:text-[#A1A1AA]">
                  {anomalies.map((a) => {
                    const isCritical = a.severity === "Critical";
                    const isWarning = a.severity === "Warning";
                    const scorePct = Math.round(a.anomaly_score * 100);
                    return (
                      <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-[#1B1D20]/50">
                        <td className="px-4 py-4 font-semibold text-slate-900 dark:text-[#F4F4F5]">
                          {getCowDisplayName(a.cow_id)}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              isCritical
                                ? "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"
                                : isWarning
                                ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                                : "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                            }`}
                          >
                            {t(`anomaly.sev_${a.severity.toLowerCase()}`, a.severity)}
                          </span>
                        </td>
                        <td className="px-4 py-4 font-medium text-slate-800 dark:text-[#F4F4F5]">
                          {scorePct}%
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap gap-1">
                            {(a.issue_tags || []).map((tag) => (
                              <span
                                key={tag}
                                className="rounded bg-slate-100 dark:bg-[#1B1D20] px-2 py-0.5 text-xs text-slate-700 dark:text-[#A1A1AA]"
                              >
                                {translateAnomalyTag(tag, language)}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-slate-500 dark:text-[#A1A1AA]">
                          {formatLocalizedDate(a.detected_at, language)}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                              a.resolved
                                ? "bg-slate-100 dark:bg-[#1B1D20] text-slate-600 dark:text-[#A1A1AA]"
                                : "bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300"
                            }`}
                          >
                            {a.resolved ? t("anomaly.status_resolved", "Resolved") : t("anomaly.status_active", "Active")}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedRecord(a)}
                              className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-1 text-xs text-slate-700 dark:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#151719]"
                            >
                              {t("anomaly.details", "Details")}
                            </button>
                            {!a.resolved ? (
                              <button
                                type="button"
                                onClick={() => resolveMutation.mutate(a.id)}
                                disabled={resolveMutation.isPending}
                                className="rounded-2xl border border-emerald-600 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                              >
                                {t("anomaly.resolve", "Resolve")}
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Details Modal */}
      {selectedRecord ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#151719] border border-slate-200 dark:border-[#27272A] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-[#F4F4F5]">
                {t("anomaly.anomaly_details", "Anomaly Details")}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="text-sm text-slate-500 dark:text-[#A1A1AA]"
              >
                {t("common.close", "Close")}
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700 dark:text-[#A1A1AA]">
              <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4 space-y-2">
                <div>
                  <span className="text-xs text-slate-400 dark:text-[#A1A1AA]">{t("anomaly.col_cow", "Cow")}: </span>
                  <span className="font-semibold text-slate-900 dark:text-[#F4F4F5]">{getCowDisplayName(selectedRecord.cow_id)}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 dark:text-[#A1A1AA]">{t("anomaly.col_severity", "Severity")}: </span>
                  <span className="font-semibold text-slate-900 dark:text-[#F4F4F5]">{selectedRecord.severity}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 dark:text-[#A1A1AA]">{t("anomaly.risk_score", "Score")}: </span>
                  <span className="font-semibold text-slate-900 dark:text-[#F4F4F5]">{Math.round(selectedRecord.anomaly_score * 100)}%</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 dark:text-[#A1A1AA]">{t("anomaly.description", "Description")}: </span>
                  <p className="mt-1 font-medium text-slate-800 dark:text-[#F4F4F5]">{selectedRecord.description || t("anomaly.no_description", "No description.")}</p>
                </div>
              </div>

              {selectedRecord.details ? (
                <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4 space-y-1">
                  <div className="text-xs font-semibold text-slate-500 dark:text-[#A1A1AA] mb-2">{t("anomaly.metrics_snapshot", "Metrics Snapshot")}</div>
                  {Object.entries(selectedRecord.details).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-xs">
                      <span className="text-slate-500 dark:text-[#A1A1AA]">{k}:</span>
                      <span className="font-mono text-slate-800 dark:text-[#F4F4F5]">{v != null ? String(v) : "—"}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {!selectedRecord.resolved ? (
                <button
                  type="button"
                  onClick={() => resolveMutation.mutate(selectedRecord.id)}
                  disabled={resolveMutation.isPending}
                  className="rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {t("anomaly.mark_resolved", "Mark as Resolved")}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-4 py-2 text-xs text-slate-700 dark:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#151719]"
              >
                {t("common.close", "Close")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </DashboardLayout>
  );
}
