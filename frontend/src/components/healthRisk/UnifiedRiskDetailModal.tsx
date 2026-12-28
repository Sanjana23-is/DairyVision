import React from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  X,
  Sparkles,
  Gauge,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  AlertTriangle,
  Info,
  CheckCircle2,
  Calendar,
} from "lucide-react";
import { UnifiedRiskCase, RiskSource, SeverityLevel } from "@/services/riskCorrelation";
import { useLanguage } from "@/context/LanguageContext";
import {
  formatLocalizedDate,
  translateBreed,
  translateCowName,
  translateRiskReason,
  translateRiskText,
} from "@/utils/localize";

interface UnifiedRiskDetailModalProps {
  riskCase?: UnifiedRiskCase | null;
  onClose: () => void;
  onResolve: (item: { alertIds: string[]; anomalyIds: string[] }) => void;
  isResolving?: boolean;
}

export const UnifiedRiskDetailModal: React.FC<UnifiedRiskDetailModalProps> = ({
  riskCase,
  onClose,
  onResolve,
  isResolving,
}) => {
  const { t, language } = useLanguage();
  if (!riskCase || typeof document === "undefined") return null;

  const cowId = riskCase.cow_id;
  const cowName = translateCowName(riskCase.cow_name, language);
  const tagId = riskCase.tag_id;
  const breed = riskCase.breed ? translateBreed(riskCase.breed, language) : null;
  const severity = riskCase.highest_severity;
  const isCritical = severity === "Critical";
  const isWarning = severity === "Warning";
  const isResolved = riskCase.is_resolved;

  const severityLabel = isCritical
    ? t("status.critical", "Critical")
    : isWarning
    ? t("status.warning", "Warning")
    : t("status.normal", "Normal");

  const alertIds = riskCase.health_alerts.filter((a) => !a.resolved).map((a) => a.id);
  const anomalyIds = riskCase.anomalies.filter((a) => !a.resolved).map((a) => a.id);

  const actionList: string[] = [];
  for (const h of riskCase.health_alerts) {
    if (h.recommended_actions) {
      actionList.push(...h.recommended_actions);
    }
  }
  if (actionList.length === 0) {
    actionList.push(
      t("risk.def_act_1", "Perform physical observation during next milking cycle"),
      t("risk.def_act_2", "Check body temperature and hydration levels"),
      t("risk.def_act_3", "Verify daily feed dry matter intake and ration quality"),
    );
  }
  const uniqueActions = Array.from(new Set(actionList));

  function formatDate(iso: string) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return iso;
    }
  }

  function renderSourceBadge(src: RiskSource) {
    switch (src) {
      case "AI Anomaly":
        return (
          <span key={src} className="inline-flex items-center gap-1 rounded-md border border-purple-200 bg-purple-50 dark:border-purple-500/30 dark:bg-purple-950/40 px-2 py-0.5 text-[11px] font-semibold text-purple-700 dark:text-purple-300">
            🤖 {t("risk.src_anomaly", "AI Anomaly")}
          </span>
        );
      case "Health Alert":
        return (
          <span key={src} className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-950/40 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
            🩺 {t("risk.src_alert", "Health Alert")}
          </span>
        );
      case "Environmental":
        return (
          <span key={src} className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-950/40 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            🌤️ {t("risk.src_env", "Environmental")}
          </span>
        );
    }
  }

  function renderSeverityBadge(sev: SeverityLevel) {
    switch (sev) {
      case "Critical":
        return <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/70 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:text-rose-300">{t("status.critical", "Critical")}</span>;
      case "Warning":
        return <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/70 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-300">{t("status.warning", "Warning")}</span>;
      default:
        return <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">{t("status.normal", "Normal")}</span>;
    }
  }

  function handleResolveAll() {
    onResolve({ alertIds, anomalyIds });
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121316] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-5 bg-slate-50/70 dark:bg-[#17191D]">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-xl">🐄</span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-[#F4F4F5]">{cowName}</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {t("cow_dialog.tag", "Tag")}: {tagId}
              </span>
              {breed ? (
                <span className="rounded-md bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {breed}
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t("risk.modal_subtitle", "Aggregated Risk Case & Full Underlying Signal History")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("action.close", "Close")}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-[#F4F4F5] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-6 space-y-6">
          <div className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isCritical ? "border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300" : isWarning ? "border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300" : "border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"}`}>
            <div className="flex items-center gap-3">
              {isCritical ? (
                <AlertTriangle className="h-6 w-6 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : isWarning ? (
                <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider">
                  {t("risk.current_level", "Current Risk Level: {level}", { level: severityLabel })}
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-[#F4F4F5] mt-0.5">
                  {isResolved
                    ? t("risk.resolved_banner", "Resolved — Health Status Verified Normal")
                    : t("risk.active_banner", "Active Case Requiring Farmer Attention")}
                </div>
              </div>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold self-start sm:self-center ${isResolved ? "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300" : isCritical ? "bg-rose-200 text-rose-900 border border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-600/50" : "bg-amber-200 text-amber-900 border border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-600/50"}`}>
              {isResolved ? t("common.resolved", "Resolved") : t("risk.active_case", "Active Case")}
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-[#16171B] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300">
                <Info className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t("alert.why_flagged", "Why is this cow flagged?")}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {riskCase.sources.map((s) => renderSourceBadge(s))}
              </div>
            </div>
            <div className="space-y-2">
              {riskCase.reasons.map((reason, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm font-medium text-slate-800 dark:text-[#F4F4F5] leading-relaxed">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
                  <span>{translateRiskReason(reason, language)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#16171B] p-5">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-300">
                {t("risk.signals_log", "Recent Signals Log ({count})", { count: riskCase.signals.length })}
              </h4>
              <span className="text-[11px] text-slate-500 font-medium">
                {t("risk.signals_log_sub", "Detailed engine evidence & records")}
              </span>
            </div>
            {riskCase.signals.length === 0 ? (
              <p className="text-xs text-slate-500">{t("risk.no_signals", "No raw signal records found.")}</p>
            ) : (
              <div className="space-y-2.5">
                {riskCase.signals.map((sig) => (
                  <div key={sig.id} className="rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800/80 dark:bg-[#1B1D22] p-3 text-xs">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-bold text-slate-800 dark:text-[#F4F4F5]">{translateRiskText(sig.concern, language)}</span>
                        {renderSourceBadge(sig.source)}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 dark:text-slate-400 font-mono">{formatLocalizedDate(sig.date, language)}</span>
                        {renderSeverityBadge(sig.severity)}
                      </div>
                    </div>
                    {sig.raw_description ? (
                      <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300 font-medium">{sig.raw_description}</p>
                    ) : null}
                    {sig.metrics && Object.keys(sig.metrics).length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                        {Object.entries(sig.metrics).map(([k, v]) => (
                          <span key={k} className="rounded bg-white dark:bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            {k}: {String(v)}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 dark:border-sky-900/40 dark:bg-sky-950/20 p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-900 dark:text-sky-400 mb-2.5">
              {t("risk.mgmt_actions", "Recommended Management Actions")}
            </div>
            <ul className="space-y-2 text-xs font-medium text-sky-950 dark:text-sky-200">
              {uniqueActions.map((action, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-sky-600 dark:text-sky-400 font-bold">•</span>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-[#16171B] p-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-400 mb-3">
              {t("risk.explore_related", "Explore Related Intelligence")}
            </h4>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Link to={`/cows/${cowId}`} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#1B1D22] p-3 text-xs font-bold text-slate-800 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all">
                <span>{t("risk.cow_profile", "Cow Profile")}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link to="/predictions" className="flex items-center justify-between rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#1B1D22] p-3 text-xs font-bold text-slate-800 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all">
                <span>{t("nav.predictions", "Predictions")}</span>
                <Gauge className="h-3.5 w-3.5" />
              </Link>
              <Link to="/explainability" className="flex items-center justify-between rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#1B1D22] p-3 text-xs font-bold text-slate-800 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all">
                <span>{t("risk.why_prediction", "Why Prediction")}</span>
                <Sparkles className="h-3.5 w-3.5" />
              </Link>
              <Link to={`/digital-twin?cowId=${cowId}`} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#1B1D22] p-3 text-xs font-bold text-slate-800 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all">
                <span>{t("nav.digital_twin", "Digital Twin")}</span>
                <Layers className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 px-6 py-4 bg-slate-50/70 dark:bg-[#17191D]">
          <span className="text-xs font-medium text-slate-500">
            {t("risk.powered_by", "Powered by DairyVision AI Decision Support")}
          </span>
          <div className="flex items-center gap-3">
            {!isResolved ? (
              <button type="button" onClick={handleResolveAll} disabled={isResolving} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 transition-colors disabled:opacity-50 cursor-pointer">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t("risk.resolve_cow_case", "Resolve Cow Case")}</span>
              </button>
            ) : null}
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer">
              {t("action.close", "Close")}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default UnifiedRiskDetailModal;
