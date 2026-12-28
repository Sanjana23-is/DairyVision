import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bell, Check, Clock, AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/services/api";
import { useLanguage } from "@/context/LanguageContext";
import { translateCowName, translateRiskText } from "@/utils/localize";

interface HealthAlert {
  id: string;
  cow_id: string;
  cow_name?: string;
  alert_level: string;
  alert_type?: string;
  risk_display_name?: string;
  why_explanation?: string;
  description?: string;
  message?: string;
  resolved: boolean;
  created_at: string;
}

export function NotificationDropdown() {
  const { t, language } = useLanguage();

  const formatTimeAgo = (iso: string) => {
    try {
      const diffMs = Date.now() - new Date(iso).getTime();
      const mins = Math.max(0, Math.floor(diffMs / 60000));
      if (mins < 1) return t("notifications.just_now", "just now");
      if (mins < 60) return t("notifications.mins_ago", "{n}m ago", { n: mins });
      const hours = Math.floor(mins / 60);
      if (hours < 24) return t("notifications.hours_ago", "{n}h ago", { n: hours });
      const days = Math.floor(hours / 24);
      return t("notifications.days_ago", "{n}d ago", { n: days });
    } catch {
      return iso;
    }
  };

  const getAlertText = (alert: HealthAlert) => {
    if (alert.why_explanation) return alert.why_explanation;
    const raw = alert.message || alert.description || alert.alert_type || "";
    const translated = translateRiskText(raw, language);
    if (alert.cow_name) {
      const cname = translateCowName(alert.cow_name, language);
      return translated ? `${cname} — ${translated}` : cname;
    }
    return translated;
  };
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const { data: alerts = [], isLoading, isError } = useQuery<HealthAlert[]>({
    queryKey: ["health-alerts"],
    queryFn: async () => {
      const res = await api.get("/api/v1/health-alerts");
      return res.data;
    },
    refetchInterval: 30000,
  });

  const unreadAlerts = alerts.filter(a => !a.resolved);
  const hasUnread = unreadAlerts.length > 0;
  
  // Show only 5 most recent alerts in dropdown
  const recentAlerts = [...alerts].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5);

  const resolveMut = useMutation({
    mutationFn: async (id: string) => {
      await api.patch(`/api/v1/health-alerts/${id}`, { resolved: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["health-alerts"] });
    },
  });

  const getAlertIcon = (level: string) => {
    const lv = (level || "").toLowerCase();
    switch (lv) {
      case "critical": return <ShieldAlert className="h-4 w-4 text-rose-600" />;
      case "high":
      case "warning": return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case "medium": return <Clock className="h-4 w-4 text-amber-500" />;
      default: return <Info className="h-4 w-4 text-blue-500" />;
    }
  };

  const getAlertBg = (level: string, resolved: boolean) => {
    if (resolved) return "bg-slate-50 dark:bg-[#151719]/60";
    const lv = (level || "").toLowerCase();
    switch (lv) {
      case "critical": return "bg-rose-50/50 dark:bg-rose-950/25";
      case "high":
      case "warning": return "bg-orange-50/50 dark:bg-orange-950/25";
      case "medium": return "bg-amber-50/50 dark:bg-amber-950/25";
      default: return "bg-blue-50/50 dark:bg-blue-950/25";
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative rounded-xl p-2 text-slate-500 dark:text-[#A1A1AA] hover:bg-slate-100 dark:hover:bg-[#151719] hover:text-slate-800 dark:hover:text-[#F4F4F5] transition"
        title={t("notifications.title", "Notifications")}
        aria-label={t("notifications.title", "Notifications")}
        aria-expanded={isOpen}
      >
        <Bell className="h-4 w-4" />
        {hasUnread && (
          <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-11 z-50 w-80 rounded-2xl border border-slate-200/90 dark:border-[#27272A] bg-white dark:bg-[#151719] shadow-xl ring-1 ring-black/20 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-[#27272A] bg-slate-50/50 dark:bg-[#1B1D20]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F4F5]">
              {t("notifications.title", "Notifications")}
            </h3>
            {hasUnread && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60">
                {unreadAlerts.length} {t("notifications.new", "New")}
              </span>
            )}
          </div>

          <div className="max-h-[320px] overflow-y-auto">
            {isLoading ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500 flex justify-center">
                <svg className="animate-spin h-5 w-5 text-emerald-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            ) : isError ? (
              <div className="px-4 py-6 text-center text-xs text-rose-500">
                {t("notifications.error", "Failed to load notifications.")}
              </div>
            ) : recentAlerts.length === 0 ? (
              <div className="px-4 py-8 flex flex-col items-center justify-center text-center">
                <div className="h-10 w-10 rounded-full bg-slate-50 dark:bg-[#1B1D20] flex items-center justify-center mb-2 border border-slate-100 dark:border-[#27272A]">
                  <Bell className="h-5 w-5 text-slate-300 dark:text-[#A1A1AA]/50" />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-[#F4F4F5]">
                  {t("notifications.empty", "You're all caught up!")}
                </p>
                <p className="text-xs text-slate-400 dark:text-[#71717A] mt-1">
                  {t("notifications.empty_sub", "No new alerts at the moment.")}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#27272A]">
                {recentAlerts.map(alert => (
                  <div 
                    key={alert.id} 
                    className={`p-4 flex gap-3 transition-colors ${getAlertBg(alert.alert_level, alert.resolved)}`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {getAlertIcon(alert.alert_level)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs ${alert.resolved ? "text-slate-600 dark:text-[#A1A1AA]" : "font-semibold text-slate-900 dark:text-[#F4F4F5]"} line-clamp-2`}>
                        {getAlertText(alert)}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-[#71717A] mt-1.5 flex items-center justify-between">
                        <span>{formatTimeAgo(alert.created_at)}</span>
                        {!alert.resolved && (
                          <button
                            onClick={(e) => {
                              e.preventDefault();
                              resolveMut.mutate(alert.id);
                            }}
                            disabled={resolveMut.status === "pending"}
                            className="text-emerald-600 dark:text-emerald-400 font-semibold hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-1"
                          >
                            <Check className="h-3 w-3" />
                            {t("action.mark_read", "Mark read")}
                          </button>
                        )}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-2 border-t border-slate-100 dark:border-[#27272A] bg-slate-50 dark:bg-[#1B1D20]">
            <Link
              to="/health-alerts"
              onClick={() => setIsOpen(false)}
              className="block w-full rounded-lg py-2 text-center text-xs font-bold text-slate-600 dark:text-[#F4F4F5] hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-[#222428] transition"
            >
              {t("notifications.view_history", "View Notification History")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
