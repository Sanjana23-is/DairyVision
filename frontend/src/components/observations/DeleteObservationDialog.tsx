import { createPortal } from "react-dom";
import { useLanguage } from "@/context/LanguageContext";

export default function DeleteObservationDialog({
  observation,
  cowName,
  open = true,
  onClose,
  onDelete,
  loading,
}: {
  observation: {
    id: string;
    observation_date: string;
    cow_id: string;
  };
  cowName?: string;
  open?: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
  loading?: boolean;
}) {
  const { t } = useLanguage();
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 sm:p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold">
          {t("obs_form.delete_title", "Delete Observation")}
        </h3>
        <p className="mt-3 text-sm text-slate-600">
          {t(
            "obs_form.delete_confirm",
            "Are you sure you want to delete the observation for {cow} on {date}?",
            {
              cow: cowName ?? observation.cow_id,
              date: observation.observation_date,
            },
          )}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-2xl border px-4 text-sm"
            disabled={loading}
          >
            {t("action.cancel", "Cancel")}
          </button>
          <button
            type="button"
            onClick={() => onDelete(observation.id)}
            className="h-11 rounded-2xl bg-rose-600 px-4 text-sm text-white"
            disabled={loading}
          >
            {loading ? t("action.deleting", "Deleting…") : t("action.delete", "Delete")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
