import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, PhoneCall, UsersRound } from "lucide-react";
import { useLanguage } from "@/shared/context/LanguageContext";
import { AdminBookOnBehalfModal } from "./AdminBookOnBehalfModal";
import { AdminPatientsTab } from "./AdminPatientsTab";
import { AdminAppointmentsTab } from "./AdminAppointmentsTab";
import type { PatientsPageTab } from "../operations.types";
import { PATIENTS_TAB_PARAMS } from "../visitRoutes";
import styles from "../../AdminDashboardPage.module.css";

const tabButtonClass = (active: boolean) =>
  `pb-3 px-4 text-sm font-bold flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 transition ${
    active
      ? "border-teal-600 text-teal-700"
      : "border-transparent text-slate-500 hover:text-slate-800"
  }`;

export function AdminPatientsSection() {
  const { lang } = useLanguage();
  const vi = lang === "vi";
  const client = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isBookOnBehalfOpen, setIsBookOnBehalfOpen] = useState(false);

  // The URL is the only source of the active tab, so reloads and links restore it.
  const activeTab: PatientsPageTab =
    searchParams.get("tab") === "appointments" ? "appointments" : "patients";

  // Pushes a history entry so Back returns to the previous tab.
  const handleTabChange = (tab: PatientsPageTab) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tab === "appointments") {
        next.set("tab", "appointments");
        // Patients-tab state is not an appointment filter.
        PATIENTS_TAB_PARAMS.forEach((key) => next.delete(key));
      } else next.delete("tab");
      return next;
    });

  const tabs: {
    id: PatientsPageTab;
    label: string;
    icon: typeof UsersRound;
  }[] = [
    { id: "patients", label: vi ? "Bệnh nhân" : "Patients", icon: UsersRound },
    {
      id: "appointments",
      label: vi ? "Lịch hẹn" : "Appointments",
      icon: CalendarDays,
    },
  ];

  return (
    <section className={styles.sectionCard}>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 mb-6">
        <div
          role="tablist"
          aria-label={vi ? "Quản lý bệnh nhân" : "Patient Management"}
          className="flex min-w-0 max-w-full items-center gap-2 overflow-x-auto"
        >
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`patients-page-tab-${id}`}
              aria-selected={activeTab === id}
              aria-controls={`patients-page-panel-${id}`}
              onClick={() => handleTabChange(id)}
              className={tabButtonClass(activeTab === id)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setIsBookOnBehalfOpen(true)}
          className="mb-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-teal-600 sm:min-h-0 sm:w-auto px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
        >
          <PhoneCall size={14} />
          <span>
            {vi
              ? "Tiếp nhận & Đặt lịch tại quầy / Hotline"
              : "Reception & Hotline Booking"}
          </span>
        </button>
      </div>

      <div
        role="tabpanel"
        id={`patients-page-panel-${activeTab}`}
        aria-labelledby={`patients-page-tab-${activeTab}`}
      >
        {activeTab === "appointments" ? (
          <AdminAppointmentsTab />
        ) : (
          <AdminPatientsTab />
        )}
      </div>

      {isBookOnBehalfOpen && (
        <AdminBookOnBehalfModal
          isOpen={isBookOnBehalfOpen}
          onClose={() => setIsBookOnBehalfOpen(false)}
          onSuccess={() => {
            void client.invalidateQueries({
              queryKey: ["booking", "admin-patients"],
            });
            void client.invalidateQueries({
              queryKey: ["booking", "admin-appointments"],
            });
          }}
        />
      )}
    </section>
  );
}
