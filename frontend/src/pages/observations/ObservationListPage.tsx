import { useMemo, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { formatLocalizedDate, translateCowName, translateHealthCondition } from "@/utils/localize";
import {
  fetchObservations,
  Observation,
  createObservation,
  updateObservation,
  deleteObservation,
} from "@/services/observation";
import { fetchCows, Cow } from "@/services/cow";
import DeleteObservationDialog from "@/components/observations/DeleteObservationDialog";
import ObservationForm from "@/components/observations/ObservationForm";
import BulkUploadModal from "@/components/observations/BulkUploadModal";
import {
  FileSpreadsheet,
  Plus,
  Search,
  MoreVertical,
  Eye,
  Edit2,
  Trash2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

type ToastMessage = {
  type: "success" | "error";
  message: string;
};

function formatDate(dateStr: string) {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function getHealthBadgeStyle(condition: string | null | undefined, lang: any) {
  const normalized = (condition || "").toLowerCase().trim();
  if (normalized === "fever" || normalized === "mastitis" || normalized === "critical") {
    return {
      label: translateHealthCondition(condition || "critical", lang),
      className: "bg-rose-50 text-rose-800 border border-rose-200/80 font-bold",
    };
  }
  if (normalized === "lameness" || normalized === "warning" || normalized === "mild") {
    return {
      label: translateHealthCondition(condition || "warning", lang),
      className: "bg-amber-50 text-amber-800 border border-amber-200/80 font-bold",
    };
  }
  return {
    label: translateHealthCondition(condition || "normal", lang),
    className: "bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold",
  };
}

export default function ObservationListPage() {
  const { currentFarmId } = useAuth();
  const { t, language } = useLanguage();
  const farmId = currentFarmId || localStorage.getItem("current_farm_id");
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [selectedCow, setSelectedCow] = useState("");
  const [selectedHealth, setSelectedHealth] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [adding, setAdding] = useState(false);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [editing, setEditing] = useState<Observation | null>(null);
  const [deleting, setDeleting] = useState<Observation | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Close overflow actions menu on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMenuId(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const {
    data: observations = [],
    isLoading,
    isError,
    error,
  } = useQuery<Observation[], Error>({
    queryKey: ["observations", farmId],
    queryFn: () => fetchObservations(farmId as string),
    enabled: !!farmId,
    staleTime: 1000 * 30,
  });

  const { data: cows = [] } = useQuery<Cow[], Error>({
    queryKey: ["cows", farmId],
    queryFn: () => fetchCows(farmId as string),
    enabled: !!farmId,
    staleTime: 1000 * 30,
  });

  const cowNameById = useMemo(() => {
    const map = new Map<string, string>();
    cows.forEach((cow) => map.set(cow.id, cow.name || cow.tag_id || "Unknown cow"));
    return map;
  }, [cows]);

  const cowName = (id: string) => cowNameById.get(id) ?? "Unknown cow";

  const filteredObservations = useMemo(() => {
    let result = [...observations];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((o) => {
        const cName = cowName(o.cow_id).toLowerCase();
        const dateStr = o.observation_date.toLowerCase();
        const notesStr = (o.notes || "").toLowerCase();
        return cName.includes(q) || dateStr.includes(q) || notesStr.includes(q);
      });
    }

    if (selectedCow) {
      result = result.filter((o) => o.cow_id === selectedCow);
    }

    if (selectedHealth) {
      result = result.filter(
        (o) => (o.health_condition || "normal").toLowerCase() === selectedHealth.toLowerCase(),
      );
    }

    result.sort((a, b) => {
      const da = new Date(a.observation_date).getTime();
      const db = new Date(b.observation_date).getTime();
      return sortOrder === "newest" ? db - da : da - db;
    });

    return result;
  }, [observations, search, selectedCow, selectedHealth, sortOrder, cowNameById]);

  const [isExpanded, setIsExpanded] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Reset pagination when search/filter/sort parameters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCow, selectedHealth, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredObservations.length / pageSize));

  const visibleObservations = useMemo(() => {
    if (!isExpanded) {
      return filteredObservations.slice(0, 5);
    }
    const start = (currentPage - 1) * pageSize;
    return filteredObservations.slice(start, start + pageSize);
  }, [filteredObservations, isExpanded, currentPage, pageSize]);

  const createMut = useMutation<Observation, Error, Partial<Observation>>({
    mutationFn: (payload) => createObservation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["observations", farmId] });
      setAdding(false);
      setToast({
        type: "success",
        message: "Daily observation added successfully.",
      });
    },
    onError: (err) => {
      setToast({
        type: "error",
        message: err.message || "Unable to add observation.",
      });
    },
  });

  const updateMut = useMutation<Observation, Error, { id: string; data: Partial<Observation> }>({
    mutationFn: ({ id, data }) => {
      const payload = farmId ? { ...data, farm_id: farmId } : data;
      return updateObservation(id, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["observations", farmId] });
      setEditing(null);
      setToast({
        type: "success",
        message: "Observation updated successfully.",
      });
    },
    onError: (err) => {
      setToast({
        type: "error",
        message: err.message || "Unable to update observation.",
      });
    },
  });

  const deleteMut = useMutation<void, Error, string>({
    mutationFn: (id) => deleteObservation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["observations", farmId] });
      setDeleting(null);
      setToast({
        type: "success",
        message: "Observation deleted successfully.",
      });
    },
    onError: (err) => {
      setToast({
        type: "error",
        message: err.message || "Unable to delete observation.",
      });
    },
  });

  const cowOptions = useMemo(() => {
    return cows
      .map((cow) => ({ id: cow.id, name: cow.name || cow.tag_id || "Unknown cow" }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [cows]);

  const clearToast = () => setToast(null);

  if (!farmId) {
    return (
      <DashboardLayout>
        <div className="mx-auto max-w-7xl rounded-2xl border border-amber-100 bg-amber-50 p-6 shadow-sm text-amber-900 font-sans">
          <p className="mb-3 font-semibold">
            {t("obs.no_farm_title", "No farm selected. Please select a farm before viewing observations.")}
          </p>
          <p className="mb-3 text-xs">
            {t("obs.no_farm_sub", "If you don't have a farm yet, create your first farm.")}
          </p>
          <div>
            <Link
              to="/farms"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700 transition"
            >
              {t("obs.create_first_farm", "Create Your First Farm")}
            </Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-7xl space-y-6 select-none font-sans">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#F4F4F5] tracking-tight">
              {t("obs.title", "Daily Observations")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-[#A1A1AA] mt-0.5">
              {t("obs.subtitle", "Track daily milk yield, feed intake, and cattle health observations over time.")}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setBulkUploading(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/90 dark:border-emerald-500/20 bg-emerald-50/70 dark:bg-[#151719] px-4 py-2.5 text-xs font-bold text-emerald-900 dark:text-emerald-400 shadow-2xs hover:bg-emerald-100 dark:hover:bg-[#222428] hover:border-emerald-300 dark:hover:border-emerald-500 transition-all duration-200"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>{t("action.bulk_import", "Bulk Import CSV")}</span>
            </button>
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700 active:bg-emerald-800 transition-all duration-200 border-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{t("action.add_observation", "Add Observation")}</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar Card */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-[#27272A] bg-white dark:bg-[#151719] p-4 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400 dark:text-[#A1A1AA]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("action.search", "Search...")}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] pl-9 pr-3 text-xs text-slate-900 dark:text-[#F4F4F5] placeholder:text-slate-400 dark:placeholder:text-[#A1A1AA]/60 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 font-medium"
              />
            </div>

            {/* Cow Filter */}
            <div className="relative">
              <select
                value={selectedCow}
                onChange={(e) => setSelectedCow(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-[#27272A] px-3 text-xs text-slate-900 dark:text-[#F4F4F5] font-semibold focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 bg-white dark:bg-[#1B1D20] appearance-none cursor-pointer"
              >
                <option value="" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">{t("obs.all_cows_opt", "All cows ▾")}</option>
                {cowOptions.map((cow) => (
                  <option key={cow.id} value={cow.id} className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">
                    {translateCowName(cow.name, language)}
                  </option>
                ))}
              </select>
            </div>

            {/* Health Filter */}
            <div className="relative">
              <select
                value={selectedHealth}
                onChange={(e) => setSelectedHealth(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-[#27272A] px-3 text-xs text-slate-900 dark:text-[#F4F4F5] font-semibold focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 bg-white dark:bg-[#1B1D20] appearance-none cursor-pointer"
              >
                <option value="" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">{t("obs.filter_health_all", "Health: All ▾")}</option>
                <option value="normal" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">{t("obs.filter_health_normal", "Health: Normal")}</option>
                <option value="lameness" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">{t("obs.filter_health_warn", "Health: Warning / Lameness")}</option>
                <option value="fever" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">{t("obs.filter_health_fever", "Health: Critical / Fever")}</option>
                <option value="mastitis" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">{t("obs.filter_health_mastitis", "Health: Critical / Mastitis")}</option>
              </select>
            </div>

            {/* Sort Date Filter */}
            <div className="relative">
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
                className="h-10 w-full rounded-xl border border-slate-200 dark:border-[#27272A] px-3 text-xs text-slate-900 dark:text-[#F4F4F5] font-semibold focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 bg-white dark:bg-[#1B1D20] appearance-none cursor-pointer"
              >
                <option value="newest" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">{t("obs.sort_newest", "Date: Latest First ▾")}</option>
                <option value="oldest" className="dark:bg-[#1B1D20] dark:text-[#F4F4F5]">{t("obs.sort_oldest", "Date: Oldest First ▾")}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Toast Feedback Alert */}
        {toast && (
          <div
            className={`rounded-xl border p-3.5 text-xs font-bold flex items-center justify-between shadow-2xs ${
              toast.type === "success"
                ? "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-500/10 text-emerald-900 dark:text-emerald-300"
                : "border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300"
            }`}
          >
            <div>{toast.message}</div>
            <button
              onClick={clearToast}
              className="text-xs opacity-70 hover:opacity-100 font-bold"
            >
              {t("common.dismiss", "Dismiss")}
            </button>
          </div>
        )}

        {/* Main Data Table Area */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="rounded-2xl border border-slate-200/90 dark:border-[#27272A] bg-white dark:bg-[#151719] p-8 text-center text-xs font-semibold text-slate-500 dark:text-[#A1A1AA] shadow-xs">
              {t("obs.loading", "Loading daily observations...")}
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-6 text-xs font-semibold text-rose-800 dark:text-rose-300 shadow-xs">
              {t("obs.load_error", "Error loading observations: {msg}", { msg: error?.message ?? "" })}
            </div>
          ) : filteredObservations.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/90 dark:border-[#27272A] bg-white dark:bg-[#151719] p-12 text-center text-xs text-slate-500 dark:text-[#A1A1AA] shadow-xs space-y-2">
              <p className="font-bold text-slate-800 dark:text-[#F4F4F5] text-sm">{t("obs.none_found", "No daily observations found")}</p>
              <p>
                {t("obs.none_found_hint", "Use Add Observation or Bulk Import CSV to create records.")}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 dark:border-[#27272A] bg-white dark:bg-[#151719] shadow-xs">
              {/* Table Subheader Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 dark:border-[#27272A] bg-slate-50/60 dark:bg-[#1B1D20]/50">
                <div className="flex items-center gap-2.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20" />
                  <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-[#F4F4F5] tracking-tight">
                    {isExpanded ? t("obs.all_obs", "All Observations") : t("obs.latest_5", "Latest 5 Observations")}
                  </h2>
                  <span className="rounded-full bg-slate-200/80 dark:bg-[#27272A] px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-[#A1A1AA]">
                    {isExpanded
                      ? t("obs.total_records", "{count} total records", { count: filteredObservations.length })
                      : t("obs.showing_5_of", "Showing 5 of {total}", { total: filteredObservations.length })}
                  </span>
                </div>
                {isExpanded && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsExpanded(false);
                      setCurrentPage(1);
                    }}
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:underline transition"
                  >
                    {t("obs.show_latest_5", "← Show Latest 5 Only")}
                  </button>
                )}
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 dark:bg-[#1B1D20] border-b border-slate-200/80 dark:border-[#27272A] text-slate-500 dark:text-[#A1A1AA] font-bold text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4 font-extrabold">{t("obs.date", "Date")}</th>
                      <th className="py-3.5 px-4 font-extrabold">{t("obs.cow", "Cow")}</th>
                      <th className="py-3.5 px-4 font-extrabold">{t("obs.milk_yield", "Milk Yield")}</th>
                      <th className="py-3.5 px-4 font-extrabold">{t("obs.feed_kg", "Feed (kg)")}</th>
                      <th className="py-3.5 px-4 font-extrabold">{t("obs.health_condition", "Health Condition")}</th>
                      <th className="py-3.5 px-4 text-right font-extrabold">{t("obs.actions", "Actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#27272A] font-medium text-slate-800 dark:text-[#F4F4F5]">
                    {visibleObservations.map((obs) => {
                      const badge = getHealthBadgeStyle(obs.health_condition, language);
                      const isMenuOpen = activeMenuId === obs.id;

                      return (
                        <tr
                          key={obs.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-[#222428] transition-colors duration-150 group"
                        >
                          {/* Date */}
                          <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-[#F4F4F5]">
                            {formatLocalizedDate(obs.observation_date, language)}
                          </td>

                          {/* Cow Avatar & Clickable Link */}
                          <td className="py-3.5 px-4">
                            <Link
                              to={`/cows/${obs.cow_id}`}
                              className="inline-flex items-center gap-2 font-bold text-slate-900 dark:text-[#F4F4F5] hover:text-emerald-700 dark:hover:text-emerald-400 transition group-hover:text-emerald-900 dark:group-hover:text-emerald-300"
                            >
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-500/20 text-xs">
                                🌾
                              </span>
                              <span className="truncate max-w-[160px]">
                                {translateCowName(cowName(obs.cow_id), language)}
                              </span>
                            </Link>
                          </td>

                          {/* Milk Yield */}
                          <td className="py-3.5 px-4 font-extrabold text-slate-950 dark:text-[#F4F4F5]">
                            {obs.milk_produced_liters != null
                              ? `${obs.milk_produced_liters.toFixed(1)} ${t("common.l_unit", "L")}`
                              : "—"}
                          </td>

                          {/* Feed (kg) */}
                          <td className="py-3.5 px-4 text-slate-700 dark:text-[#F4F4F5] font-semibold">
                            {obs.feed_quantity_kg != null
                              ? `${obs.feed_quantity_kg.toFixed(1)} ${t("common.kg_unit", "kg")}`
                              : "—"}
                          </td>

                          {/* Health Condition Semantic Badge */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] capitalize ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </td>

                          {/* Compact Overflow ··· Actions Menu */}
                          <td className="py-3.5 px-4 text-right relative">
                            <div className="relative inline-block text-left">
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveMenuId(isMenuOpen ? null : obs.id)
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] text-slate-500 dark:text-[#A1A1AA] hover:border-slate-300 dark:hover:border-emerald-500 hover:bg-slate-50 dark:hover:bg-[#222428] hover:text-slate-900 dark:hover:text-[#F4F4F5] transition-all duration-150"
                                title={t("obs.actions_menu", "Actions menu")}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>

                              {isMenuOpen && (
                                <>
                                  <div
                                    className="fixed inset-0 z-40"
                                    onClick={() => setActiveMenuId(null)}
                                  />
                                  <div className="absolute right-0 top-10 z-50 w-44 rounded-2xl border border-slate-200/90 dark:border-[#27272A] bg-white dark:bg-[#151719] p-1.5 shadow-xl ring-1 ring-black/20 text-xs space-y-0.5 animate-in fade-in zoom-in-95 duration-150">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        navigate(`/observations/${obs.id}`);
                                      }}
                                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left font-semibold text-slate-700 dark:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#222428] transition"
                                    >
                                      <Eye className="h-3.5 w-3.5 text-slate-500 dark:text-[#A1A1AA]" />
                                      <span>{t("obs.view_details", "View Details")}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setEditing(obs);
                                      }}
                                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left font-semibold text-slate-700 dark:text-[#F4F4F5] hover:bg-slate-50 dark:hover:bg-[#222428] transition"
                                    >
                                      <Edit2 className="h-3.5 w-3.5 text-slate-500 dark:text-[#A1A1AA]" />
                                      <span>{t("obs.edit_record", "Edit Record")}</span>
                                    </button>
                                    <div className="border-t border-slate-100 dark:border-[#27272A] my-1" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMenuId(null);
                                        setDeleting(obs);
                                      }}
                                      className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                                    >
                                      <Trash2 className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400" />
                                      <span>{t("obs.delete_record", "Delete Record")}</span>
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Table Footer: View All Toggle / Pagination Controls */}
              {!isExpanded && filteredObservations.length > 5 && (
                <div className="border-t border-slate-100 dark:border-[#27272A] p-4 bg-slate-50/40 dark:bg-[#1B1D20]/40 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-[#A1A1AA]">
                    {t("obs.showing_5_recorded", "Showing 5 of {total} recorded observations", { total: filteredObservations.length })}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsExpanded(true);
                      setCurrentPage(1);
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 dark:border-emerald-500/30 bg-emerald-50/90 dark:bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 hover:border-emerald-400 dark:hover:border-emerald-500/50 shadow-2xs transition-all duration-200"
                  >
                    <span>{t("obs.view_all_count", "View All Observations ({count})", { count: filteredObservations.length })}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              {isExpanded && (
                <div className="border-t border-slate-100 dark:border-[#27272A] p-3.5 bg-slate-50/40 dark:bg-[#1B1D20]/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <p className="text-slate-500 dark:text-[#A1A1AA]">
                      {t("obs.showing_range", "Showing {start} to {end} of {total} observations", {
                        start: (currentPage - 1) * pageSize + 1,
                        end: Math.min(currentPage * pageSize, filteredObservations.length),
                        total: filteredObservations.length,
                      })}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsExpanded(false);
                        setCurrentPage(1);
                      }}
                      className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold"
                    >
                      {t("obs.collapse_5", "(Collapse to 5)")}
                    </button>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-2.5 text-xs font-semibold text-slate-700 dark:text-[#F4F4F5] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-[#222428] transition"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>{t("obs.previous", "Previous")}</span>
                      </button>
                      <div className="flex items-center gap-1 px-2 font-semibold text-slate-600 dark:text-[#A1A1AA]">
                        <span>{t("obs.page_of", "Page {page} of {total}", { page: currentPage, total: totalPages })}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="flex h-8 items-center gap-1 rounded-lg border border-slate-200 dark:border-[#27272A] bg-white dark:bg-[#1B1D20] px-2.5 text-xs font-semibold text-slate-700 dark:text-[#F4F4F5] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-[#222428] transition"
                      >
                        <span>{t("obs.next", "Next")}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modals */}
        <ObservationForm
          open={adding}
          cowOptions={cowOptions}
          onClose={() => setAdding(false)}
          onSave={(data) => createMut.mutateAsync({ ...data, farm_id: farmId })}
        />

        <ObservationForm
          open={!!editing}
          observation={editing}
          cowOptions={cowOptions}
          onClose={() => setEditing(null)}
          onSave={(data) =>
            editing && updateMut.mutateAsync({ id: editing.id, data })
          }
        />

        {deleting && (
          <DeleteObservationDialog
            open={!!deleting}
            observation={deleting}
            cowName={cowName(deleting.cow_id)}
            onClose={() => setDeleting(null)}
            onDelete={(id) => deleteMut.mutate(id)}
            loading={deleteMut.isPending}
          />
        )}

        <BulkUploadModal
          open={bulkUploading}
          farmId={farmId}
          cows={cows}
          onClose={() => setBulkUploading(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["observations", farmId] });
          }}
        />
      </div>
    </DashboardLayout>
  );
}
