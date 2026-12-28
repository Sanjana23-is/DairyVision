import React, { useMemo } from "react";
import { createPortal } from "react-dom";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { Farm } from "@/services/farm";
import { useLanguage } from "@/context/LanguageContext";

type FormData = {
  name: string;
  description?: string;
  location_city?: string;
  location_country?: string;
  latitude?: number;
  longitude?: number;
};

export default function EditFarmDialog({
  open,
  onClose,
  farm,
  onSave,
  loading,
  error,
}: {
  open: boolean;
  onClose: () => void;
  farm: Farm | null;
  onSave: (id: string, payload: Partial<FormData>) => void;
  loading?: boolean;
  error?: string;
}) {
  const { t } = useLanguage();

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(1, t("farm.name_required", "Farm name is required")),
        description: z.string().optional(),
        location_city: z.string().optional(),
        location_country: z.string().optional(),
        latitude: z.preprocess(
          (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
          z
            .number()
            .min(-90, t("farm.lat_min", "Latitude must be >= -90"))
            .max(90, t("farm.lat_max", "Latitude must be <= 90"))
            .optional(),
        ),
        longitude: z.preprocess(
          (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
          z
            .number()
            .min(-180, t("farm.lng_min", "Longitude must be >= -180"))
            .max(180, t("farm.lng_max", "Longitude must be <= 180"))
            .optional(),
        ),
      }),
    [t],
  );

  const resolver = useMemo(() => zodResolver(schema) as unknown as Resolver<FormData>, [schema]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({ resolver });

  // populate when farm changes or dialog opens
  React.useEffect(() => {
    if (farm && open) {
      reset({
        name: farm.name,
        description: farm.description ?? "",
        location_city: farm.location_city ?? "",
        location_country: farm.location_country ?? "",
        latitude: farm.latitude ?? undefined,
        longitude: farm.longitude ?? undefined,
      });
    }
  }, [farm, open, reset]);

  // Close on Escape
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onClose]);

  if (!open || !farm || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 dark:bg-black/70 p-4 sm:p-6 backdrop-blur-xs"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit((v) => onSave(farm.id, v))}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#151719] border border-slate-200 dark:border-[#27272A] p-5 sm:p-6 shadow-xl space-y-4 my-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F4F4F5]">
              {t("farm.edit_title", "Edit Farm Details")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#A1A1AA] mt-0.5">
              {t("farm.edit_subtitle", "Update your farm's name, location, or description.")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label={t("farm.cancel", "Cancel")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1B1D20] hover:text-slate-700 dark:hover:text-[#F4F4F5] transition disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-[#F4F4F5]">
              {t("farm.name", "Farm Name")}
            </label>
            <input
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-900 dark:text-[#F4F4F5] focus:border-emerald-600 focus:outline-none"
              {...register("name")}
            />
            {errors.name && (
              <div className="text-rose-600 dark:text-rose-400 text-xs mt-0.5">
                {String(errors.name.message)}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-2">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-[#F4F4F5]">
                {t("farm.city", "City / Village")}
              </label>
              <input
                placeholder={t("farm.city_placeholder", "e.g. Pune")}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-900 dark:text-[#F4F4F5] focus:border-emerald-600 focus:outline-none"
                {...register("location_city")}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-[#F4F4F5]">
                {t("farm.country", "Country")}
              </label>
              <input
                placeholder={t("farm.country_placeholder", "e.g. India")}
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-900 dark:text-[#F4F4F5] focus:border-emerald-600 focus:outline-none"
                {...register("location_country")}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-2">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-[#F4F4F5]">
                {t("farm.latitude", "Latitude (optional)")}
              </label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 12.9716"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-900 dark:text-[#F4F4F5] focus:border-emerald-600 focus:outline-none"
                {...register("latitude")}
              />
              {errors.latitude && (
                <div className="text-rose-600 dark:text-rose-400 text-xs mt-0.5">
                  {String(errors.latitude.message)}
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-[#F4F4F5]">
                {t("farm.longitude", "Longitude (optional)")}
              </label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 77.5946"
                className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-900 dark:text-[#F4F4F5] focus:border-emerald-600 focus:outline-none"
                {...register("longitude")}
              />
              {errors.longitude && (
                <div className="text-rose-600 dark:text-rose-400 text-xs mt-0.5">
                  {String(errors.longitude.message)}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 dark:text-[#F4F4F5]">
              {t("farm.description", "Description (optional)")}
            </label>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-xs text-slate-900 dark:text-[#F4F4F5] focus:border-emerald-600 focus:outline-none resize-none"
              {...register("description")}
            />
          </div>

          {error && <div className="text-rose-600 dark:text-rose-400 text-xs mt-1">{error}</div>}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#27272A]">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-4 py-2.5 sm:py-2 text-xs font-semibold text-slate-700 dark:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#151719]"
              disabled={loading}
            >
              {t("farm.cancel", "Cancel")}
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 sm:py-2 text-xs font-bold text-white transition disabled:opacity-50"
              disabled={loading}
            >
              {loading ? t("farm.saving", "Saving...") : t("action.save_changes", "Save Changes")}
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body,
  );
}
