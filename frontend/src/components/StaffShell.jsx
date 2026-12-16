import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Cookie, LogOut, Store } from "lucide-react";

const ROLE_LABEL = { owner: "Owner", admin: "Admin", kasir: "Kasir" };
const ROLE_COLOR = {
  owner: "bg-[#D9531E] text-white",
  admin: "bg-[#EAA122] text-white",
  kasir: "bg-[#2563EB] text-white",
};

export default function StaffShell({ title, subtitle, children, tabs }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAF6F0]">
      <header className="sticky top-0 z-40 bg-[#251C17] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-9 w-9 rounded-xl bg-[#D9531E] flex items-center justify-center shrink-0"><Cookie size={20} /></span>
            <div className="min-w-0">
              <div className="font-extrabold leading-none truncate">Cemilan<span className="text-[#EAA122]">Ku</span></div>
              <div className="text-[11px] text-white/60 leading-none mt-1">Panel Pengelola</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`hidden sm:inline text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${ROLE_COLOR[user?.role] || "bg-white/20"}`}>
              {ROLE_LABEL[user?.role] || user?.role}
            </span>
            <button onClick={() => navigate("/")} data-testid="view-store-btn"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20">
              <Store size={15} /> <span className="hidden sm:inline">Lihat Toko</span>
            </button>
            <button onClick={async () => { await logout(); navigate("/login"); }} data-testid="logout-btn"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-[#D9531E] hover:bg-[#B83F12]">
              <LogOut size={15} /> <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#251C17]">{title}</h1>
          {subtitle && <p className="text-[#7A6E65] mt-1 text-sm">{subtitle}</p>}
        </div>
        {tabs}
        {children}
      </div>
    </div>
  );
}
