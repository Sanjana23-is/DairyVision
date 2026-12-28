import DashboardLayout from "@/layouts/DashboardLayout";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchPredictions,
  deletePrediction,
  type MilkPrediction,
} from "@/services/prediction";
import { fetchCows, Cow } from "@/services/cow";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { translateCowName } from "@/utils/localize";
import DeletePredictionDialog from "@/components/predictions/DeletePredictionDialog";
import PredictionHistoryTable from "@/components/predictions/PredictionHistoryTable";
import PredictionDetailsModal from "@/components/predictions/PredictionDetailsModal";
import { fetchObservations } from "@/services/observation";

export default function PredictionHistoryPage() {
  const qc = useQueryClient();
  const { currentFarmId } = useAuth();
  const { t, language } = useLanguage();
  const [detailsPrediction, setDetailsPrediction] =
    useState<MilkPrediction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MilkPrediction | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    data = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["predictions", currentFarmId],
    queryFn: () => fetchPredictions(currentFarmId as string),
    enabled: !!currentFarmId,
  });

  const { data: observations = [] } = useQuery({
    queryKey: ["observations", currentFarmId],
    queryFn: () => fetchObservations(currentFarmId as string),
    enabled: !!currentFarmId,
  });

  const { data: cows = [] } = useQuery<Cow[], Error>({
    queryKey: ["cows", currentFarmId],
    queryFn: () => fetchCows(currentFarmId as string),
    enabled: !!currentFarmId,
  });

  const cowNameById = useMemo(() => {
    const map = new Map<string, string>();
    cows.forEach((cow) =>
      map.set(
        cow.id,
        cow.name || cow.tag_id
          ? translateCowName(cow.name || cow.tag_id, language)
          : t("common.unknown_cow", "Unknown cow"),
      ),
    );
    return map;
  }, [cows, t, language]);

  const obsDateById = useMemo(() => {
    const map = new Map<string, string>();
    observations.forEach((o: any) => {
      if (o.id && o.observation_date) {
        map.set(o.id, o.observation_date);
      }
    });
    return map;
  }, [observations]);

  const deleteMutation = useMutation<void, any, string>({
    mutationFn: deletePrediction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["predictions", currentFarmId] });
      setToast({
        type: "success",
        message: t("pred_hist.deleted", "Prediction deleted successfully."),
      });
      setDeleteTarget(null);
    },
    onError: (err) => {
      setToast({
        type: "error",
        message: err?.message || t("pred_hist.err_delete", "Unable to delete prediction."),
      });
    },
  });

  const handleDeleteConfirmation = (prediction: MilkPrediction) => {
    setDeleteTarget(prediction);
  };

  const handleDelete = (predictionId: string) => {
    deleteMutation.mutate(predictionId);
  };

  const handleCloseToast = () => setToast(null);

  const detailsCowName = detailsPrediction
    ? cowNameById.get(detailsPrediction.cow_id)
    : undefined;
  const detailsObsDate = detailsPrediction?.observation_id
    ? obsDateById.get(detailsPrediction.observation_id)
    : undefined;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F4F4F5]">
          {t("pred_hist.title", "Prediction History")}
        </h2>

        {toast ? (
          <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-4 shadow-sm">
            <div
              className={`text-sm font-semibold ${toast.type === "success" ? "text-sky-700 dark:text-sky-400" : "text-rose-700 dark:text-rose-400"}`}
            >
              {toast.message}
            </div>
            <button
              type="button"
              onClick={handleCloseToast}
              className="mt-3 text-xs text-slate-500 dark:text-[#A1A1AA] underline"
            >
              {t("risk.dismiss", "Dismiss")}
            </button>
          </div>
        ) : null}

        <div>
          {isLoading ? (
            <div className="rounded-2xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#151719] p-6 text-slate-500 dark:text-[#A1A1AA] shadow-sm">
              {t("pred_hist.loading", "Loading predictions...")}
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-6 text-rose-700 dark:text-rose-300">
              {t("pred_hist.err_load", "Error loading predictions.")} {(error as any)?.message}
            </div>
          ) : (
            <PredictionHistoryTable
              data={data}
              cowNameById={cowNameById}
              obsDateById={obsDateById}
              onOpenDetails={setDetailsPrediction}
              onRequestDelete={handleDeleteConfirmation}
              deletingId={deleteMutation.variables}
            />
          )}
        </div>
      </div>

      {detailsPrediction ? (
        <PredictionDetailsModal
          prediction={detailsPrediction}
          cowName={detailsCowName}
          observationDate={detailsObsDate}
          onClose={() => setDetailsPrediction(null)}
        />
      ) : null}

      {deleteTarget ? (
        <DeletePredictionDialog
          prediction={deleteTarget}
          cowName={cowNameById.get(deleteTarget.cow_id) ?? deleteTarget.cow_id}
          open={true}
          loading={deleteMutation.isPending}
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDelete}
        />
      ) : null}
    </DashboardLayout>
  );
}
