import { createPortal } from "react-dom";
import { MilkPrediction } from "@/services/prediction";
import { Sparkles, Activity, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { formatLocalizedDate, translateCowName } from "@/utils/localize";

export default function PredictionDetailsModal({
  prediction,
  cowName,
  observationDate,
  open = true,
  onClose,
}: {
  prediction: MilkPrediction;
  cowName?: string;
  observationDate?: string;
  open?: boolean;
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  if (!open || typeof document === "undefined") return null;

  const hasRange = prediction.confidence_lower != null && prediction.confidence_upper != null;
  const isHistorical = prediction.confidence_data_status === "historical";
  const na = t("common.na", "N/A");

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70 p-4 sm:p-6 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#151719] shadow-2xl border border-slate-200 dark:border-[#27272A]">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#27272A] px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-[#F4F4F5]">
                {t("pred.intel_title", "Milk Yield Prediction Intelligence")}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">
                {t("pred.intel_subtitle", "Detailed forecast evaluation and uncertainty bounds")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("action.close", "Close")}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B1D20] hover:text-slate-700 dark:hover:text-[#F4F4F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A1A1AA]">
                {t("pred.predicted_yield", "Predicted Milk Yield")}
              </div>
              <div className="mt-2 text-3xl font-black text-slate-950 dark:text-[#F4F4F5]">
                {prediction.predicted_milk_yield.toFixed(2)}{" "}
                <span className="text-sm font-semibold text-slate-500 dark:text-[#A1A1AA]">
                  {t("common.l_per_day", "L/day")}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#A1A1AA]">
                {t("pred.confidence_indicator", "Model Confidence Indicator")}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-3xl font-black text-sky-950 dark:text-[#F4F4F5]">
                  {prediction.confidence_score != null
                    ? `${Math.round(prediction.confidence_score * 100)}%`
                    : t("pred.estimated", "Estimated")}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    isHistorical
                      ? "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/20"
                      : "bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60"
                  }`}
                >
                  {isHistorical
                    ? t("pred.hist_fit", "Historical Fit")
                    : t("pred.limited_history", "Limited History")}
                </span>
              </div>
            </div>
          </div>

          {/* Estimated Prediction Range Box */}
          <div className="rounded-2xl border border-sky-100 dark:border-sky-900/40 bg-sky-50/40 dark:bg-sky-950/20 p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-sky-300 uppercase tracking-wider">
              <Activity className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              {t("pred.est_range", "Estimated Prediction Range")}
            </div>
            <div className="text-xl font-black text-slate-900 dark:text-[#F4F4F5]">
              {hasRange
                ? `${prediction.confidence_lower!.toFixed(2)} – ${prediction.confidence_upper!.toFixed(2)} ${t("common.l_per_day", "L/day")}`
                : t("pred.est_baseline", "Estimated from baseline error")}
            </div>
            <p className="text-xs font-medium text-slate-600 dark:text-[#A1A1AA]">
              {isHistorical
                ? t("pred.hist_range_desc", "Range estimated from historical prediction errors for this farm.")
                : t("pred.limited_range_desc", "Range estimated with limited historical data.")}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4 text-xs">
              <div className="font-bold text-slate-500 dark:text-[#A1A1AA] uppercase tracking-wider">
                {t("alert.subject_cow", "Subject Cow")}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900 dark:text-[#F4F4F5]">{cowName ? translateCowName(cowName, language) : na}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4 text-xs">
              <div className="font-bold text-slate-500 dark:text-[#A1A1AA] uppercase tracking-wider">
                {t("alert.obs_date", "Observation Date")}
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900 dark:text-[#F4F4F5]">{observationDate ? formatLocalizedDate(observationDate, language) : na}</div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4 text-xs">
              <div className="font-bold text-slate-500 dark:text-[#A1A1AA] uppercase tracking-wider">
                {t("pred.timestamp", "Prediction Timestamp")}
              </div>
              <div className="mt-1 font-medium text-slate-800 dark:text-[#F4F4F5]">
                {prediction.prediction_timestamp
                  ? formatLocalizedDate(prediction.prediction_timestamp, language, true)
                  : na}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20] p-4 text-xs">
              <div className="font-bold text-slate-500 dark:text-[#A1A1AA] uppercase tracking-wider">
                {t("pred.model_version", "Model Engine Version")}
              </div>
              <div className="mt-1 font-mono text-xs text-slate-800 dark:text-emerald-400">
                {prediction.model_version ?? na}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
