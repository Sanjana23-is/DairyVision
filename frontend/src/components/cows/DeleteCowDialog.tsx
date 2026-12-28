import { createPortal } from "react-dom";
import { useLanguage } from "@/context/LanguageContext";

export default function DeleteCowDialog({
  cow,
  open = true,
  onClose,
  onDelete,
  isSubmitting,
  submitError,
}: {
  cow: any;
  open?: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
  isSubmitting?: boolean;
  submitError?: string | null;
}) {
  const { t } = useLanguage();
  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#151719] border border-slate-200 dark:border-[#27272A] p-6 shadow-xl text-slate-900 dark:text-[#F4F4F5]">
        <h3 className="mb-3 text-lg font-bold text-slate-900 dark:text-[#F4F4F5]">
          {t("cow_dialog.delete_title", "Delete Cow")}
        </h3>
        <p className="text-sm text-slate-600 dark:text-[#A1A1AA]">
          {t(
            "cow_dialog.delete_confirm",
            "Are you sure you want to delete {name} (tag: {tag})?",
            { name: cow.name, tag: cow.tag },
          )}
        </p>
        {submitError && (
          <div className="mt-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            {submitError}
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-4 py-2 text-sm font-semibold text-slate-700 dark:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#222428]"
            disabled={isSubmitting}
          >
            {t("action.cancel", "Cancel")}
          </button>
          <button
            onClick={() => onDelete(cow.id)}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60 shadow-xs"
            disabled={isSubmitting}
          >
            {isSubmitting ? t("action.deleting", "Deleting…") : t("action.delete", "Delete")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
