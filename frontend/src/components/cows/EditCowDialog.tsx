import { useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { fetchBreeds } from "@/services/breed";
import { useLanguage } from "@/context/LanguageContext";
import { translateBreed } from "@/utils/localize";

type FormData = {
  name: string;
  breed?: string;
  status: "active" | "dry" | "sick" | "deceased" | "sold";
  age_years?: number;
  age_months_part?: number;
  weight_kg?: number;
};

export default function EditCowDialog({
  cow,
  open,
  onClose,
  onSave,
  isSubmitting,
  submitError,
}: {
  cow: any;
  open?: boolean;
  onClose: () => void;
  onSave: (id: string, data: Record<string, any>) => void;
  isSubmitting?: boolean;
  submitError?: string | null;
}) {
  const { t, language } = useLanguage();

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(1, t("cow_dialog.err_name", "Name is required")),
        breed: z.string().optional(),
        status: z.enum(["active", "dry", "sick", "deceased", "sold"], {
          message: t("cow_dialog.err_status", "Status is required"),
        }),
        age_years: z.preprocess(
          (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
          z.number().min(0, t("cow_dialog.err_years", "Years must be 0 or greater")).optional(),
        ),
        age_months_part: z.preprocess(
          (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
          z
            .number()
            .min(0, t("cow_dialog.err_months", "Months must be between 0 and 11"))
            .max(11, t("cow_dialog.err_months", "Months must be between 0 and 11"))
            .optional(),
        ),
        weight_kg: z.preprocess(
          (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
          z.number().positive(t("cow_dialog.err_weight", "Weight must be greater than 0")).optional(),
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

  const { data: breeds = [] } = useQuery({
    queryKey: ["breeds"],
    queryFn: fetchBreeds,
    enabled: Boolean(open),
  });

  useEffect(() => {
    if (cow) {
      const totalMonths = typeof cow.age_months === "number" ? cow.age_months : undefined;
      const yrs = totalMonths !== undefined ? Math.floor(totalMonths / 12) : undefined;
      const mos = totalMonths !== undefined ? totalMonths % 12 : undefined;

      reset({
        name: cow.name ?? "",
        breed: cow.breed ?? cow.breed_id ?? "",
        status: cow.status ?? "active",
        age_years: yrs,
        age_months_part: mos,
        weight_kg: cow.weight_kg ?? undefined,
      });
    }
  }, [cow, reset]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit((v) => {
          const yrs = v.age_years ?? 0;
          const mos = v.age_months_part ?? 0;
          const totalAgeMonths =
            v.age_years !== undefined || v.age_months_part !== undefined
              ? yrs * 12 + mos
              : undefined;

          onSave(cow.id, {
            name: v.name,
            breed: v.breed,
            status: v.status,
            weight_kg: v.weight_kg,
            age_months: totalAgeMonths,
          });
        })}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#151719] border border-slate-200 dark:border-[#27272A] p-6 shadow-xl text-slate-900 dark:text-[#F4F4F5]"
      >
        <h3 className="mb-4 text-lg font-bold text-slate-900 dark:text-[#F4F4F5]">
          {t("cow_dialog.edit_title", "Edit Cow")}
        </h3>
        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-[#A1A1AA]">
              {t("cow_dialog.name", "Name")}
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-sm text-slate-900 dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              {...register("name")}
            />
            {errors.name && (
              <div className="text-rose-600 dark:text-rose-400 text-xs mt-1">
                {String(errors.name.message)}
              </div>
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-[#A1A1AA]">
              {t("cow_dialog.tag", "Tag")}
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20]/50 px-3 py-2 text-sm text-slate-500 dark:text-[#A1A1AA]"
              value={cow?.tag ?? ""}
              disabled
              readOnly
            />
            <div className="text-xs text-slate-400 dark:text-[#A1A1AA] mt-1">
              {t("cow_dialog.tag_locked", "Tag can't be changed after a cow is created.")}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-[#A1A1AA]">
              {t("cow_dialog.age", "Age")}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <input
                  type="number"
                  min="0"
                  placeholder={t("cow_dialog.years_placeholder", "Years (e.g. 4)")}
                  className="w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-sm text-slate-900 dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  {...register("age_years")}
                />
                {errors.age_years && (
                  <div className="text-rose-600 dark:text-rose-400 text-xs mt-1">
                    {String(errors.age_years.message)}
                  </div>
                )}
              </div>
              <div>
                <input
                  type="number"
                  min="0"
                  max="11"
                  placeholder={t("cow_dialog.months_placeholder", "Months (0–11)")}
                  className="w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-sm text-slate-900 dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  {...register("age_months_part")}
                />
                {errors.age_months_part && (
                  <div className="text-rose-600 dark:text-rose-400 text-xs mt-1">
                    {String(errors.age_months_part.message)}
                  </div>
                )}
              </div>
            </div>
            <div className="text-xs text-slate-400 dark:text-[#A1A1AA] mt-1">
              {t("cow_dialog.age_approx", "Approximate age is okay.")}
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-[#A1A1AA]">
              {t("cow_dialog.weight", "Weight (kg)")}
            </label>
            <input
              type="number"
              step="any"
              placeholder={t("cow_dialog.weight_placeholder", "e.g. 500")}
              className="w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-sm text-slate-900 dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              {...register("weight_kg")}
            />
            {errors.weight_kg && (
              <div className="text-rose-600 dark:text-rose-400 text-xs mt-1">
                {String(errors.weight_kg.message)}
              </div>
            )}
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-[#A1A1AA]">
              {t("cow_dialog.breed", "Breed")}
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-sm text-slate-900 dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              {...register("breed")}
            >
              <option value="" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                {t("cow_dialog.select_breed", "Select breed")}
              </option>
              {breeds.map((b) => (
                <option key={b.id} value={b.id} className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                  {translateBreed(b.canonical_name, language)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-[#A1A1AA]">
              {t("cow_dialog.status", "Status")}
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-3 py-2 text-sm text-slate-900 dark:text-[#F4F4F5] focus:outline-none focus:ring-2 focus:ring-emerald-500"
              {...register("status")}
            >
              <option value="" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                {t("cow_dialog.select_status", "Select status")}
              </option>
              <option value="active" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                {t("cow_status.active", "Active")}
              </option>
              <option value="dry" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                {t("cow_status.dry", "Dry")}
              </option>
              <option value="sick" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                {t("cow_status.sick", "Sick")}
              </option>
              <option value="deceased" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                {t("cow_status.deceased", "Deceased")}
              </option>
              <option value="sold" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                {t("cow_status.sold", "Sold")}
              </option>
            </select>
            {errors.status && (
              <div className="text-rose-600 dark:text-rose-400 text-xs mt-1">
                {String(errors.status.message)}
              </div>
            )}
          </div>

          {submitError && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              {submitError}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-4 py-2 text-sm font-semibold text-slate-700 dark:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#222428]"
              disabled={isSubmitting}
            >
              {t("action.cancel", "Cancel")}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60 shadow-xs"
              disabled={isSubmitting}
            >
              {isSubmitting ? t("action.saving", "Saving…") : t("action.save", "Save")}
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body,
  );
}
