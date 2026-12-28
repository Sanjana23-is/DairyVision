import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import DashboardLayout from "@/layouts/DashboardLayout";
import { fetchObservation } from "@/services/observation";
import { fetchCow } from "@/services/cow";
import { useLanguage } from "@/context/LanguageContext";
import { formatLocalizedDate, translateCowName } from "@/utils/localize";

export default function ObservationDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  const {
    data: observation,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["observation", id],
    queryFn: () => fetchObservation(id as string),
    enabled: !!id,
  });

  const { data: cow } = useQuery({
    queryKey: ["cow", observation?.cow_id],
    queryFn: () => fetchCow(observation!.cow_id),
    enabled: !!observation?.cow_id,
  });

  function formatHealthCondition(cond?: string | null): string {
    const val = (cond || "normal").toLowerCase().trim();
    const map: Record<string, string> = {
      normal: t("bulk.health_normal", "Healthy"),
      healthy: t("bulk.health_normal", "Healthy"),
      fever: t("obs_form.cond_fever", "Fever / High Temp"),
      mastitis: t("obs_form.cond_mastitis", "Mastitis / Udder Issue"),
      lameness: t("obs_form.cond_lameness", "Lameness / Leg Issue"),
      respiratory: t("obs_form.cond_respiratory", "Respiratory / Coughing"),
      digestive: t("obs_form.cond_digestive", "Digestive / Bloat"),
      other: t("obs_form.cond_other", "Other Issue"),
    };
    return map[val] || cond || t("status.normal", "Normal");
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl font-sans">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 text-xs font-bold text-slate-500 dark:text-[#A1A1AA] hover:text-slate-800 dark:hover:text-[#F4F4F5]"
        >
          ← {t("action.back", "Back")}
        </button>

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-8 text-center text-xs text-slate-500 dark:text-[#A1A1AA]">
            {t("obs_detail.loading", "Loading observation...")}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-6 text-xs text-rose-600 dark:text-rose-400">
            {(error as any)?.message ?? t("obs_detail.err_load", "Failed to load observation")}
          </div>
        ) : !observation ? (
          <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-8 text-center text-xs text-slate-500 dark:text-[#A1A1AA]">
            {t("obs_detail.not_found", "No observation found.")}
          </div>
        ) : (
          <div className="space-y-6 rounded-3xl border border-slate-100 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-[#F4F4F5]">
                {t("obs_detail.title", "Observation Details")}
              </h2>
              <p className="text-sm text-slate-500 dark:text-[#A1A1AA]">
                {t("obs_detail.recorded_on", "Recorded on {date}", {
                  date: formatLocalizedDate(observation.observation_date, language),
                })}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4">
                <div className="text-sm text-slate-500 dark:text-[#A1A1AA]">{t("obs.cow", "Cow")}</div>
                <div className="font-bold text-slate-900 dark:text-[#F4F4F5]">
                  {cow?.name ? translateCowName(cow.name, language) : observation.cow_id}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4">
                <div className="text-sm text-slate-500 dark:text-[#A1A1AA]">{t("obs_detail.total_milk", "Total Milk")}</div>
                <div className="font-bold text-slate-900 dark:text-[#F4F4F5]">
                  {observation.milk_produced_liters ?? "—"} {t("common.l_short", "L")}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4">
                <div className="text-sm text-slate-500 dark:text-[#A1A1AA]">{t("obs_detail.total_feed", "Total Feed")}</div>
                <div className="font-bold text-slate-900 dark:text-[#F4F4F5]">
                  {observation.feed_quantity_kg ?? "—"} {t("common.kg_unit", "kg")}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4">
                <div className="text-sm text-slate-500 dark:text-[#A1A1AA]">{t("obs_detail.recorded_by", "Recorded by")}</div>
                <div className="font-bold text-slate-900 dark:text-[#F4F4F5]">
                  {observation.observed_by ?? t("obs_detail.unknown", "Unknown")}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-sm font-semibold text-slate-700 dark:text-[#A1A1AA] mb-2">
                  {t("obs_form.health_section", "Health Information")}
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4">
                    <div className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">
                      {t("obs_detail.condition", "Condition")}
                    </div>
                    <div className="mt-1 font-bold text-slate-800 dark:text-[#F4F4F5]">
                      {formatHealthCondition(
                        observation.health_condition || observation.symptoms?.condition,
                      )}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4">
                    <div className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">
                      {t("obs_detail.body_temp", "Body Temperature")}
                    </div>
                    <div className="mt-1 font-bold text-slate-800 dark:text-[#F4F4F5]">
                      {observation.body_temperature_c != null ? `${observation.body_temperature_c} °C` : "—"}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4">
                    <div className="text-xs text-slate-500 dark:text-[#A1A1AA] font-medium">
                      {t("obs_detail.bcs", "Body Condition (BCS)")}
                    </div>
                    <div className="mt-1 font-bold text-slate-800 dark:text-[#F4F4F5]">
                      {observation.body_condition_score != null ? `${observation.body_condition_score} / 5.0` : "—"}
                    </div>
                  </div>
                </div>
              </div>

              {observation.health_notes ? (
                <div>
                  <div className="text-sm text-slate-500 dark:text-[#A1A1AA]">
                    {t("obs_form.health_notes", "Health Notes")}
                  </div>
                  <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4 text-slate-700 dark:text-[#F4F4F5]">
                    {observation.health_notes}
                  </div>
                </div>
              ) : null}

              <div>
                <div className="text-sm text-slate-500 dark:text-[#A1A1AA]">
                  {t("obs_form.general_notes", "General Notes")}
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20] p-4 text-slate-700 dark:text-[#F4F4F5]">
                  {observation.notes ?? t("obs_detail.no_notes", "No additional notes.")}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
