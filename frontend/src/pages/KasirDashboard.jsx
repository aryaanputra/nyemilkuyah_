import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import StaffShell from "@/components/StaffShell";
import OrdersManager from "@/components/OrdersManager";
import { STATUS_LABEL } from "@/lib/format";
import { Clock, CheckCircle2, Cog, PackageCheck, Trophy } from "lucide-react";

export default function KasirDashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get("/dashboard/kasir").then((r) => setD(r.data)); }, []);

  const cards = d ? [
    { icon: Clock, label: "Menunggu Pembayaran", value: d.status_counts.menunggu_pembayaran, color: "#EAA122" },
    { icon: CheckCircle2, label: "Sudah Dibayar", value: d.status_counts.pembayaran_berhasil, color: "#2D6A4F" },
    { icon: Cog, label: "Diproses", value: d.status_counts.diproses, color: "#2563EB" },
    { icon: PackageCheck, label: "Siap Diambil", value: d.status_counts.siap, color: "#7c3aed" },
    { icon: Trophy, label: "Selesai", value: d.status_counts.selesai, color: "#059669" },
  ] : [];

  return (
    <StaffShell title="Dashboard Kasir" subtitle="Verifikasi pembayaran & proses pesanan pelanggan">
      {d && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <div key={i} data-testid={`kasir-kpi-${i}`} className="bg-white border border-[#E6DBCF] rounded-2xl p-4">
                <span className="h-8 w-8 rounded-lg flex items-center justify-center mb-2" style={{ background: c.color + "22", color: c.color }}><Icon size={16} /></span>
                <div className="text-2xl font-extrabold text-[#251C17]">{c.value}</div>
                <div className="text-[11px] text-[#7A6E65] font-semibold leading-tight mt-0.5">{c.label}</div>
              </div>
            );
          })}
        </div>
      )}
      <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
        <h3 className="font-bold text-[#251C17] mb-4">Antrian Pesanan</h3>
        <OrdersManager role="kasir" />
      </div>
    </StaffShell>
  );
}
