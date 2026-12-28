import { createPortal } from "react-dom";
import { useLanguage } from "@/context/LanguageContext";

export default function DeleteFarmDialog({
  open,
  onClose,
  onDelete,
  loading,
  farmName,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onDelete: () => void;
  loading?: boolean;
  farmName?: string | null;
  error?: string;
}) {
  const { t } = useLanguage();
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h3 className="mb-4 text-lg font-semibold">
          {t("farm.delete_title", "Delete Farm")}
        </h3>
        <p className="mb-4">
          {t(
            "farm.delete_confirm",
            "Are you sure you want to delete {name}? This action cannot be undone.",
            { name: farmName ?? t("farm.this_farm", "this farm") },
          )}
        </p>

        {error && <div className="text-rose-600 text-sm mb-4">{error}</div>}

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-xl border px-3 py-1.5 text-sm"
            disabled={loading}
          >
            {t("action.cancel", "Cancel")}
          </button>
          <button
            onClick={onDelete}
            className="rounded-xl bg-rose-600 px-3 py-1.5 text-sm text-white"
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
