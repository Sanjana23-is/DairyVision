import { useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import DashboardLayout from "@/layouts/DashboardLayout";
import { fetchCow } from "@/services/cow";
import { fetchBreeds } from "@/services/breed";
import { fetchObservations } from "@/services/observation";
import { fetchPredictions } from "@/services/prediction";
import { fetchHealthAlerts } from "@/services/healthAlert";
import { fetchRecommendations } from "@/services/recommendation";
import { useLanguage } from "@/context/LanguageContext";
import { formatAgeLocalized, formatLocalizedDate, translateBreed, translateCowName, translateRiskText } from "@/utils/localize";
import {
  ArrowLeft,
  Gauge,
  Sparkles,
  AlertTriangle,
  Repeat,
  FlaskConical,
  Scale,
  Calendar,
  ChevronRight,
} from "lucide-react";

export default function CowDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<"overview" | "observations" | "predictions" | "health" | "recommendations">("overview");

  const {
    data: cow,
    isLoading: isCowLoading,
    isError: isCowError,
    error: cowError,
  } = useQuery({
    queryKey: ["cow", id],
    queryFn: () => fetchCow(id as string),
    enabled: !!id,
  });

  const { data: breedsList = [] } = useQuery({
    queryKey: ["breeds"],
    queryFn: fetchBreeds,
    staleTime: 1000 * 60 * 5,
  });

  const breedNameById = useMemo(() => {
    const map = new Map<string, string>();
    breedsList.forEach((b: any) => map.set(b.id, b.canonical_name || b.name));
    return map;
  }, [breedsList]);

  const displayBreed =
    translateBreed(
      cow?.breed_name ||
        (cow?.breed ? breedNameById.get(cow.breed) : null) ||
        cow?.breed,
      language,
    ) ||
    t("cow_detail.standard_breed", "Standard Breed");

  const { data: observations = [] } = useQuery({
    queryKey: ["cowObservations", id],
    queryFn: async () => {
      const all = await fetchObservations(cow?.farm_id);
      return all.filter((o: any) => o.cow_id === id);
    },
    enabled: !!cow?.farm_id && !!id,
  });

  const { data: predictions = [] } = useQuery({
    queryKey: ["cowPredictions", id],
    queryFn: async () => {
      const all = await fetchPredictions(cow?.farm_id);
      return all.filter((p: any) => p.cow_id === id);
    },
    enabled: !!cow?.farm_id && !!id,
  });

  const { data: alerts = [] } = useQuery({
    queryKey: ["cowAlerts", id],
    queryFn: () => fetchHealthAlerts({ farm_id: cow?.farm_id, cow_id: id }),
    enabled: !!cow?.farm_id && !!id,
  });

  const { data: recs = [] } = useQuery({
    queryKey: ["cowRecs", id],
    queryFn: async () => {
      const all = await fetchRecommendations({ farm_id: cow?.farm_id });
      return all.filter((r: any) => r.cow_id === id);
    },
    enabled: !!cow?.farm_id && !!id,
  });

  if (isCowLoading) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-5xl">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
            {t("cow_detail.loading", "Loading animal profile & AI intelligence...")}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (isCowError || !cow) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-5xl space-y-4">
          <button
            onClick={() => navigate("/cows")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("cow_detail.back", "Back to Cows")}
          </button>
          <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-800 shadow-sm">
            {(cowError as any)?.message || t("cow_detail.not_found", "Cow record not found.")}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const latestPred = predictions[0] || null;
  const activeAlerts = alerts.filter((a: any) => !a.resolved);
  const pendingRecs = recs.filter((r: any) => !r.completed);

  const statusKey = (cow.status || "active").toLowerCase();
  const statusLabel = t(`cow_status.${statusKey}`, (cow.status || "ACTIVE").toUpperCase());
  const na = t("common.na", "N/A");

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="space-y-3">
          <button
            onClick={() => navigate("/cows")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("cow_detail.back", "Back to Cows")}
          </button>

          <div className="rounded-3xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 shadow-sm flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="text-4xl">🐄</span>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-2xl font-black text-slate-950 dark:text-[#F4F4F5]">
                    {cow.name ? translateCowName(cow.name, language) : t("cow_detail.unnamed", "Unnamed Cow")}
                  </h1>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      cow.status === "active"
                        ? "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                        : "bg-slate-100 dark:bg-[#1B1D20] text-slate-600 dark:text-[#A1A1AA]"
                    }`}
                  >
                    ● {statusLabel}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-[#A1A1AA] flex flex-wrap items-center gap-2">
                  <span>{t("cow_dialog.tag", "Tag")}: <strong className="text-slate-700 dark:text-[#F4F4F5]">{cow.tag || cow.id.slice(0, 8)}</strong></span>
                  <span>·</span>
                  <span>{t("cow_dialog.breed", "Breed")}: <strong className="text-slate-700 dark:text-[#F4F4F5]">{displayBreed}</strong></span>
                  <span>·</span>
                  <span>{t("cow_dialog.age", "Age")}: <strong className="text-slate-700 dark:text-[#F4F4F5]">{formatAgeLocalized(cow.age_months, language)}</strong></span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 overflow-x-auto rounded-2xl bg-slate-100/80 dark:bg-[#1B1D20] p-1 text-xs font-semibold border border-transparent dark:border-[#27272A]">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`rounded-xl px-3 py-1.5 transition ${activeTab === "overview" ? "bg-white dark:bg-[#151719] text-slate-950 dark:text-[#F4F4F5] shadow-xs font-bold" : "text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5]"}`}
              >
                {t("cow_detail.tab_overview", "Overview")}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("observations")}
                className={`rounded-xl px-3 py-1.5 transition ${activeTab === "observations" ? "bg-white dark:bg-[#151719] text-slate-950 dark:text-[#F4F4F5] shadow-xs font-bold" : "text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5]"}`}
              >
                {t("cow_detail.tab_obs", "Observations ({count})", { count: observations.length })}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("predictions")}
                className={`rounded-xl px-3 py-1.5 transition ${activeTab === "predictions" ? "bg-white dark:bg-[#151719] text-slate-950 dark:text-[#F4F4F5] shadow-xs font-bold" : "text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5]"}`}
              >
                {t("cow_detail.tab_preds", "Predictions ({count})", { count: predictions.length })}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("health")}
                className={`rounded-xl px-3 py-1.5 transition ${activeTab === "health" ? "bg-white dark:bg-[#151719] text-slate-950 dark:text-[#F4F4F5] shadow-xs font-bold" : "text-slate-600 dark:text-[#A1A1AA] hover:text-slate-900 dark:hover:text-[#F4F4F5]"}`}
              >
                {t("cow_detail.tab_health", "Health ({count})", { count: activeAlerts.length })}
              </button>
            </div>
          </div>
        </div>

        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="rounded-3xl border border-sky-100 dark:border-sky-900/40 bg-sky-50/40 dark:bg-[#151719] p-5 shadow-xs space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-sky-900 dark:text-sky-400 flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                <span>{t("cow_detail.ai_actions", "AI Decision Intelligence Actions")}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link to="/predictions" className="inline-flex items-center gap-1.5 rounded-2xl bg-white dark:bg-[#1B1D20] border border-sky-200 dark:border-[#27272A] px-3.5 py-2 text-xs font-bold text-sky-900 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-[#222428] transition shadow-2xs">
                  <Gauge className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{t("cow_detail.view_preds", "View Predictions")}</span>
                </Link>
                <Link to="/explainability" className="inline-flex items-center gap-1.5 rounded-2xl bg-white dark:bg-[#1B1D20] border border-purple-200 dark:border-[#27272A] px-3.5 py-2 text-xs font-bold text-purple-900 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-[#222428] transition shadow-2xs">
                  <Sparkles className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                  <span>{t("cow_detail.why_pred", "Why This Prediction? (SHAP)")}</span>
                </Link>
                <Link to="/health-alerts" className="inline-flex items-center gap-1.5 rounded-2xl bg-white dark:bg-[#1B1D20] border border-rose-200 dark:border-[#27272A] px-3.5 py-2 text-xs font-bold text-rose-900 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-[#222428] transition shadow-2xs">
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                  <span>{t("cow_detail.health_issues", "Health Issues ({count})", { count: activeAlerts.length })}</span>
                </Link>
                <Link to="/recommendations" className="inline-flex items-center gap-1.5 rounded-2xl bg-white dark:bg-[#1B1D20] border border-emerald-200 dark:border-[#27272A] px-3.5 py-2 text-xs font-bold text-emerald-900 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-[#222428] transition shadow-2xs">
                  <Repeat className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{t("cow_detail.action_recs", "Action Recommendations ({count})", { count: pendingRecs.length })}</span>
                </Link>
                <Link to="/simulation" className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900 dark:bg-emerald-900/60 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:hover:bg-emerald-800/80 transition shadow-2xs">
                  <FlaskConical className="h-3.5 w-3.5 text-sky-400" />
                  <span>{t("cow_detail.simulate_cow", "Simulate This Cow (What-If)")}</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5] flex items-center gap-2">
                  <Scale className="h-4 w-4 text-slate-500 dark:text-[#A1A1AA]" />
                  {t("cow_detail.identity", "Animal Identity & Physical Characteristics")}
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#1B1D20] p-3 border border-transparent dark:border-[#27272A]">
                    <span className="text-slate-400 dark:text-[#A1A1AA] font-semibold uppercase tracking-wider text-[10px] block">{t("cows.weight", "WEIGHT")}</span>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-[#F4F4F5] mt-0.5 block">
                      {cow.weight_kg ? `${cow.weight_kg} ${t("common.kg_unit", "kg")}` : t("cow_detail.not_recorded", "Not recorded")}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#1B1D20] p-3 border border-transparent dark:border-[#27272A]">
                    <span className="text-slate-400 dark:text-[#A1A1AA] font-semibold uppercase tracking-wider text-[10px] block">{t("cows.age", "AGE")}</span>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-[#F4F4F5] mt-0.5 block">{formatAgeLocalized(cow.age_months, language)}</span>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#1B1D20] p-3 border border-transparent dark:border-[#27272A]">
                    <span className="text-slate-400 dark:text-[#A1A1AA] font-semibold uppercase tracking-wider text-[10px] block">{t("cows.breed", "BREED")}</span>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-[#F4F4F5] mt-0.5 block">{displayBreed}</span>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#1B1D20] p-3 border border-transparent dark:border-[#27272A]">
                    <span className="text-slate-400 dark:text-[#A1A1AA] font-semibold uppercase tracking-wider text-[10px] block">{t("cow_detail.tag_number", "Tag Number")}</span>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-[#F4F4F5] mt-0.5 block">{cow.tag || "—"}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5] flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    {t("cow_detail.latest_pred", "Latest Yield Prediction")}
                  </h3>
                  <Link to="/explainability" className="text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline">
                    {t("cow_detail.view_shap", "View SHAP →")}
                  </Link>
                </div>
                {latestPred ? (
                  <div className="rounded-2xl border border-sky-100 dark:border-sky-900/40 bg-sky-50/50 dark:bg-[#1B1D20] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 dark:text-[#A1A1AA]">{t("pred.predicted_yield", "Predicted Yield")}</span>
                      <span className="text-2xl font-black text-sky-950 dark:text-sky-300">
                        {latestPred.predicted_milk_yield.toFixed(1)} {t("common.l_per_day", "L/day")}
                      </span>
                    </div>
                    {latestPred.confidence_lower != null && latestPred.confidence_upper != null && (
                      <p className="text-[11px] font-semibold text-slate-600 dark:text-[#A1A1AA]">
                        {t("cow_detail.est_range", "Estimated Range")}: {latestPred.confidence_lower.toFixed(1)} – {latestPred.confidence_upper.toFixed(1)} {t("common.l_per_day", "L/day")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-100 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4 text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">
                    {t("cow_detail.no_pred_yet", "No prediction generated yet for this animal.")}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5] flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  {t("cow_detail.recent_obs", "Recent Observations")}
                </h3>
                <Link to="/observations" className="text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline">
                  {t("cow_detail.all_obs", "All Observations →")}
                </Link>
              </div>
              {observations.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium p-4 border border-dashed border-slate-200 dark:border-[#27272A] rounded-2xl text-center">
                  {t("cow_detail.no_obs_yet", "No observation records logged for this animal yet.")}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-[#27272A] text-xs">
                  {observations.slice(0, 3).map((obs: any) => (
                    <div key={obs.id} className="py-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-[#F4F4F5]">{formatLocalizedDate(obs.observation_date, language)}</div>
                        <div className="text-slate-500 dark:text-[#A1A1AA] mt-0.5">
                          {t("cow_detail.milk_short", "Milk")}: <strong className="text-slate-700 dark:text-[#F4F4F5]">{obs.milk_produced_liters ?? "—"} {t("common.l_short", "L")}</strong> · {t("cow_detail.feed_short", "Feed")}: <strong className="text-slate-700 dark:text-[#F4F4F5]">{obs.feed_quantity_kg ?? "—"} {t("common.kg_unit", "kg")}</strong>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-400 dark:text-[#A1A1AA]" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "observations" && (
          <div className="rounded-3xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5]">
              {t("cow_detail.recorded_obs", "Recorded Daily Observations")}
            </h3>
            {observations.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-[#A1A1AA] p-6 text-center">
                {t("cow_detail.no_obs_entries", "No observation entries found.")}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#27272A] text-xs">
                {observations.map((obs: any) => (
                  <div key={obs.id} className="py-3.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-[#F4F4F5]">{formatLocalizedDate(obs.observation_date, language)}</span>
                      <div className="text-slate-500 dark:text-[#A1A1AA] mt-1">
                        {t("cow_detail.milk_short", "Milk")}: {obs.milk_produced_liters != null ? `${obs.milk_produced_liters} ${t("common.l_short", "L")}` : na} · {t("cow_detail.feed_short", "Feed")}: {obs.feed_quantity_kg != null ? `${obs.feed_quantity_kg} ${t("common.kg_unit", "kg")}` : na} · {t("cow_detail.temp_short", "Temp")}: {obs.body_temperature_c != null ? `${obs.body_temperature_c}°C` : na}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "predictions" && (
          <div className="rounded-3xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5]">
              {t("pred_hist.title", "Yield Predictions History")}
            </h3>
            {predictions.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-[#A1A1AA] p-6 text-center">
                {t("cow_detail.no_pred_entries", "No prediction entries found.")}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#27272A] text-xs">
                {predictions.map((p: any) => (
                  <div key={p.id} className="py-3.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-sky-900 dark:text-sky-400">
                        {p.predicted_milk_yield.toFixed(1)} {t("common.l_per_day", "L/day")}
                      </span>
                      <div className="text-slate-500 dark:text-[#A1A1AA] mt-1">
                        {t("cow_detail.engine", "Engine")}: {p.model_version} · {t("obs.date", "Date")}: {p.prediction_timestamp ? formatLocalizedDate(p.prediction_timestamp, language) : na}
                      </div>
                    </div>
                    {p.confidence_lower != null && p.confidence_upper != null && (
                      <span className="font-semibold text-slate-600 dark:text-[#F4F4F5] bg-slate-100 dark:bg-[#1B1D20] px-2.5 py-1 rounded-xl border border-transparent dark:border-[#27272A]">
                        {p.confidence_lower.toFixed(1)} – {p.confidence_upper.toFixed(1)} {t("common.l_short", "L")}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "health" && (
          <div className="rounded-3xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5]">
              {t("cow_detail.health_alerts_title", "Health Alerts & Issues")}
            </h3>
            {alerts.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-[#A1A1AA] p-6 text-center">
                {t("cow_detail.no_alerts", "No health alerts recorded.")}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#27272A] text-xs">
                {alerts.map((a: any) => {
                  const levelLabel =
                    a.alert_level === "Critical"
                      ? t("status.critical", "Critical")
                      : a.alert_level === "Warning"
                        ? t("status.warning", "Warning")
                        : t("status.normal", "Normal");
                  return (
                  <div key={a.id} className="py-3.5 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-[#F4F4F5]">{translateRiskText(a.description || a.alert_type || "", language)}</span>
                      <div className="text-slate-500 dark:text-[#A1A1AA] mt-1">
                        {t("cow_detail.level", "Level")}: {levelLabel}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${a.resolved ? "bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300" : "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300"}`}>
                      {a.resolved ? t("common.resolved", "Resolved") : levelLabel}
                    </span>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
