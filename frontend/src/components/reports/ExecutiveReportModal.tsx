import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Printer,
  FileSpreadsheet,
  X,
  FileText,
  Thermometer,
  ShieldAlert,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { DashboardSummary, DashboardTrends } from "@/services/dashboard";
import { HealthAlert } from "@/services/healthAlert";
import { fetchObservations, Observation } from "@/services/observation";
import { useLanguage } from "@/context/LanguageContext";
import { formatLocalizedDate, translateRiskText } from "@/utils/localize";

function escapeCSVValue(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

export default function ExecutiveReportModal({
  open,
  farmId,
  summary,
  trends,
  healthAlerts = [],
  onClose,
}: {
  open: boolean;
  farmId: string;
  summary?: DashboardSummary;
  trends?: DashboardTrends;
  healthAlerts?: HealthAlert[];
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const [exportingCSV, setExportingCSV] = useState(false);

  const avgYield7d = useMemo(() => {
    if (!trends?.observation_trends || trends.observation_trends.length === 0) return 0;
    const sum = trends.observation_trends.reduce((acc, curr) => acc + (curr.total_milk_produced || 0), 0);
    return sum / trends.observation_trends.length;
  }, [trends]);

  if (!open || typeof document === "undefined") return null;

  const farmName = summary?.farm?.name || "Dairy Farm";
  const farmTimezone = summary?.farm?.timezone || "UTC";
  const reportDate = formatLocalizedDate(new Date(), language, true);

  const activeCowCount = summary?.active_cow_count ?? summary?.total_cow_count ?? 0;
  const actualMilkToday =
    summary?.todays_milk_produced ??
    summary?.total_milk_produced ??
    0;

  const temp = summary?.todays_weather?.temperature ?? 26.0;
  const humidity = summary?.todays_weather?.humidity ?? 60.0;
  const thi =
    summary?.todays_weather?.thi ??
    1.8 * temp + 32.0 - (0.55 - 0.0055 * humidity) * (1.8 * temp - 26.0);

  const lpd = t("common.l_per_day", "L/day");
  const lShort = t("common.l_short", "L");

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = async () => {
    setExportingCSV(true);
    try {
      const observations: Observation[] = await fetchObservations(farmId);

      // Keep canonical CSV column headers unchanged for compatibility with bulk importer
      const headers = [
        "observation_date",
        "cow_id",
        "milk_produced_liters",
        "feed_quantity_kg",
        "body_condition_score",
        "body_temperature_c",
        "health_condition",
        "notes",
      ];

      const csvRows = [headers.join(",")];

      observations.forEach((obs) => {
        const row = [
          escapeCSVValue(obs.observation_date),
          escapeCSVValue(obs.cow_id),
          escapeCSVValue(obs.milk_produced_liters ?? ""),
          escapeCSVValue(obs.feed_quantity_kg ?? ""),
          escapeCSVValue(obs.body_condition_score ?? ""),
          escapeCSVValue(obs.body_temperature_c ?? ""),
          escapeCSVValue(obs.health_condition ?? "normal"),
          escapeCSVValue(obs.notes || obs.health_notes || ""),
        ];
        csvRows.push(row.join(","));
      });

      const csvBlob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(csvBlob);
      const link = document.createElement("a");
      link.href = url;
      const todayStr = new Date().toISOString().slice(0, 10);
      link.setAttribute("download", `dairyvision_observations_${todayStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Failed to export observations CSV:", err);
    } finally {
      setExportingCSV(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4 sm:p-6 overflow-y-auto print:bg-white print:p-0 backdrop-blur-xs">
      <style>{`
        @media print {
          body { background-color: white !important; color: black !important; }
          nav, sidebar, header, .no-print { display: none !important; }
          .printable-report { max-height: none !important; overflow: visible !important; box-shadow: none !important; border: none !important; width: 100% !important; padding: 0 !important; margin: 0 !important; background: white !important; color: black !important; }
          table { page-break-inside: auto; }
          tr { page-break-inside: avoid; page-break-after: auto; }
        }
      `}</style>

      <div className="printable-report w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#151719] p-6 sm:p-8 shadow-2xl space-y-6 text-slate-900 dark:text-[#F4F4F5] border border-slate-200 dark:border-[#27272A]">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-[#27272A] pb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 font-bold text-xs border border-sky-200 dark:border-sky-800/60">
              <FileText className="h-4 w-4" />
            </span>
            <span className="text-sm font-bold text-slate-800 dark:text-[#F4F4F5]">
              {t("rep.viewer_title", "Executive Farm Report Viewer")}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportCSV}
              disabled={exportingCSV}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/20 bg-emerald-50 dark:bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              {exportingCSV
                ? t("rep.exporting_csv", "Exporting CSV…")
                : t("rep.export_csv", "Export Observations CSV")}
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 px-3.5 py-1.5 text-xs font-bold text-white transition shadow-sm"
            >
              <Printer className="h-3.5 w-3.5" />
              {t("rep.print_pdf", "Print / Save as PDF")}
            </button>
            <button
              onClick={onClose}
              aria-label={t("action.close", "Close")}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B1D20] hover:text-slate-700 dark:hover:text-[#F4F4F5]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="border-b border-slate-200 dark:border-[#27272A] pb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xl font-black tracking-tight text-sky-900 dark:text-sky-300">DairyVision AI</span>
              <span className="rounded-full bg-slate-100 dark:bg-[#1B1D20] px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-[#A1A1AA] border border-slate-200 dark:border-[#27272A]">
                {t("rep.summary_badge", "Executive Farm Summary")}
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-950 dark:text-[#F4F4F5] mt-1">{farmName}</h1>
            <p className="text-xs text-slate-600 dark:text-[#A1A1AA] mt-0.5">
              {t("rep.tz_subtitle", "Timezone: {tz} • Operational Intelligence Summary", { tz: farmTimezone })}
            </p>
          </div>

          <div className="sm:text-right text-xs text-slate-600 dark:text-[#A1A1AA] space-y-1">
            <div className="font-bold text-slate-900 dark:text-[#F4F4F5]">{t("rep.generated_on", "Generated On:")}</div>
            <div>{reportDate}</div>
            <div className="text-[11px] text-slate-600 dark:text-[#A1A1AA]">{t("rep.confidential", "Confidential Farm Executive Document")}</div>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-[#A1A1AA]">
            {t("rep.kpi_heading", "Key Operational Performance Indicators")}
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[#A1A1AA] uppercase tracking-wider block">{t("rep.active_herd", "Active Herd Size")}</span>
              <span className="text-2xl font-black text-slate-950 dark:text-[#F4F4F5] mt-1 block">{t("risk.cows_unit", "{count} cows", { count: activeCowCount })}</span>
              <span className="text-[11px] text-slate-600 dark:text-[#A1A1AA]">{t("rep.registered_inv", "Registered active inventory")}</span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[#A1A1AA] uppercase tracking-wider block">{t("dashboard.milk_today", "Milk Produced Today")}</span>
              <span className="text-2xl font-black text-slate-950 dark:text-[#F4F4F5] mt-1 block">{actualMilkToday.toFixed(1)} {lShort}</span>
              <span className="text-[11px] text-slate-600 dark:text-[#A1A1AA]">{t("rep.total_daily", "Total recorded daily yield")}</span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[#A1A1AA] uppercase tracking-wider block">{t("rep.avg_7d", "7-Day Average Yield")}</span>
              <span className="text-2xl font-black text-slate-950 dark:text-[#F4F4F5] mt-1 block">{avgYield7d.toFixed(1)} {lpd}</span>
              <span className="text-[11px] text-slate-600 dark:text-[#A1A1AA]">{t("rep.rolling_7d", "Rolling 7d production average")}</span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4">
              <span className="text-[11px] font-bold text-slate-600 dark:text-[#A1A1AA] uppercase tracking-wider block">{t("rep.active_alerts", "Active Health Alerts")}</span>
              <span className={`text-2xl font-black mt-1 block ${healthAlerts.length > 0 ? "text-amber-700 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                {healthAlerts.length} {t("common.active", "Active")}
              </span>
              <span className="text-[11px] text-slate-600 dark:text-[#A1A1AA]">
                {healthAlerts.length > 0 ? t("rep.requires_mon", "Requires monitoring") : t("rep.all_checks_ok", "All checks normal")}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/70 dark:bg-[#1B1D20] p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#F4F4F5] flex items-center gap-1.5">
            <Thermometer className="h-4 w-4 text-rose-500 dark:text-rose-400" />
            {t("rep.thi_heading", "Thermal Stress Index (THI) & Ambient Weather Status")}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-slate-500 dark:text-[#A1A1AA] block">{t("rep.temperature", "Temperature:")}</span>
              <strong className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5]">{temp.toFixed(1)} °C</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-[#A1A1AA] block">{t("rep.humidity", "Relative Humidity:")}</span>
              <strong className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5]">{humidity.toFixed(0)}%</strong>
            </div>
            <div>
              <span className="text-slate-500 dark:text-[#A1A1AA] block">{t("rep.thi_calc", "Calculated THI Index:")}</span>
              <strong className={`text-sm font-bold ${thi >= 79 ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                {thi.toFixed(1)} {thi >= 79 ? t("rep.stress_zone", "(Heat Stress Zone)") : t("rep.comfort_zone", "(Comfort Zone)")}
              </strong>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#F4F4F5]">
            {t("rep.trend_heading", "7-Day Milk Production & AI Forecast Trend")}
          </h3>
          {trends?.observation_trends && trends.observation_trends.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-[#27272A]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-[#1B1D20] border-b border-slate-200 dark:border-[#27272A] text-slate-700 dark:text-[#A1A1AA] font-bold">
                  <tr>
                    <th className="p-3">{t("obs.date", "Date")}</th>
                    <th className="p-3">{t("rep.col_actual_milk", "Actual Milk Produced (L)")}</th>
                    <th className="p-3">{t("rep.col_avg_fc", "Avg Forecast Yield (L/cow)")}</th>
                    <th className="p-3">{t("rep.col_obs_count", "Daily Observation Count")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#27272A] font-medium">
                  {trends.observation_trends.slice(-7).map((row, idx) => {
                    const predRow = trends.milk_yield_trends?.find((p) => p.date === row.date);
                    return (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-[#1B1D20]/80">
                        <td className="p-3 font-bold text-slate-900 dark:text-[#F4F4F5]">{formatLocalizedDate(row.date, language)}</td>
                        <td className="p-3 font-black text-sky-950 dark:text-emerald-400">{row.total_milk_produced.toFixed(1)} {lShort}</td>
                        <td className="p-3 text-slate-700 dark:text-[#F4F4F5]">
                          {(predRow?.total_predicted_milk_yield ?? predRow?.average_predicted_milk_yield) != null
                            ? `${(predRow!.total_predicted_milk_yield ?? predRow!.average_predicted_milk_yield)!.toFixed(1)} ${lShort}`
                            : t("common.na", "N/A")}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-[#A1A1AA]">{t("rep.logs_unit", "{count} logs", { count: row.observation_count })}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] p-4 text-center text-xs text-slate-500 dark:text-[#A1A1AA]">
              {t("rep.no_trend", "No daily observation trend data available for this farm yet.")}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#F4F4F5] flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            {t("rep.alerts_heading", "Unresolved Herd Health & Thermal Stress Alerts ({count})", { count: healthAlerts.length })}
          </h3>
          {healthAlerts.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-[#27272A]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-[#1B1D20] border-b border-slate-200 dark:border-[#27272A] text-slate-700 dark:text-[#A1A1AA] font-bold">
                  <tr>
                    <th className="p-3">{t("rep.col_alert_type", "Alert Type")}</th>
                    <th className="p-3">{t("common.severity", "Severity")}</th>
                    <th className="p-3">{t("rep.col_desc", "Description")}</th>
                    <th className="p-3">{t("pred.confidence", "Confidence")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#27272A] font-medium">
                  {healthAlerts.slice(0, 5).map((alert, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-[#1B1D20]/80">
                      <td className="p-3 font-bold text-slate-900 dark:text-[#F4F4F5]">{alert.risk_display_name || translateRiskText(alert.alert_type, language)}</td>
                      <td className="p-3">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${alert.alert_level === "Critical" ? "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60" : alert.alert_level === "Warning" ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60" : "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/20"}`}>
                          {alert.alert_level === "Critical"
                            ? t("status.critical", "Critical")
                            : alert.alert_level === "Warning"
                            ? t("status.warning", "Warning")
                            : t("status.normal", "Normal")}
                        </span>
                      </td>
                      <td className="p-3 text-slate-700 dark:text-[#F4F4F5] max-w-xs truncate">{alert.why_explanation || (alert.description ? translateRiskText(alert.description, language) : t("alert.health_condition", "Health Condition"))}</td>
                      <td className="p-3 font-semibold text-slate-800 dark:text-[#F4F4F5]">{(alert.confidence * 100).toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-100 dark:border-emerald-500/20 bg-emerald-50/60 dark:bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{t("rep.no_alerts_ok", "0 active health alerts reported. All monitored cows passed daily health evaluation.")}</span>
            </div>
          )}
        </div>

        {summary?.recent_recommendations && summary.recent_recommendations.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#F4F4F5] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              {t("rep.recs_heading", "Active AI Operational Recommendations")}
            </h3>
            <div className="space-y-2">
              {summary.recent_recommendations.slice(0, 3).map((rec, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-3.5 text-xs">
                  <div className="font-bold text-slate-900 dark:text-[#F4F4F5]">{rec.title}</div>
                  <div className="mt-0.5 text-slate-600 dark:text-[#A1A1AA]">{rec.description}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-slate-200 dark:border-[#27272A] pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-[#A1A1AA]">
          <span>{t("rep.footer_left", "DairyVision AI Enterprise Operations Platform")}</span>
          <span>{t("rep.footer_right", "End of Executive Summary Report")}</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
