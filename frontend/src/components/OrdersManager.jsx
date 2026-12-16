import React, { useEffect, useState, useCallback } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import { rupiah, formatDate, STATUS_LABEL, STATUS_COLOR, STATUS_FLOW, PAY_LABEL, PAYSTATUS_LABEL } from "@/lib/format";
import { toast } from "sonner";
import { MessageCircle, CheckCircle2, PackageCheck } from "lucide-react";

const TABS = [
  { k: "all", label: "Semua" },
  { k: "menunggu_pembayaran", label: "Menunggu Bayar" },
  { k: "pembayaran_berhasil", label: "Sudah Dibayar" },
  { k: "diproses", label: "Diproses" },
  { k: "siap", label: "Siap" },
  { k: "selesai", label: "Selesai" },
];

export default function OrdersManager({ role }) {
  const [tab, setTab] = useState("all");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    api.get("/orders", { params: { status: tab } }).then((r) => setOrders(r.data)).finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const verifyPayment = async (id) => {
    try { await api.put(`/orders/${id}/payment`); toast.success("Pembayaran diverifikasi"); load(); }
    catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  const changeStatus = async (id, status) => {
    try { await api.put(`/orders/${id}/status`, { status }); toast.success("Status diperbarui"); load(); }
    catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-4">
        {TABS.map((t) => (
          <button key={t.k} data-testid={`order-tab-${t.k}`} onClick={() => setTab(t.k)}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors ${tab === t.k ? "bg-[#251C17] text-white border-[#251C17]" : "bg-white text-[#7A6E65] border-[#E6DBCF]"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {loading ? <div className="py-10 text-center text-[#7A6E65]">Memuat...</div>
        : orders.length === 0 ? <div className="py-10 text-center text-[#7A6E65]">Tidak ada pesanan.</div>
        : (
          <div className="space-y-3">
            {orders.map((o) => (
              <div key={o.id} data-testid={`manage-order-${o.id}`} className="bg-white border border-[#E6DBCF] rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-bold text-[#251C17]">#{o.order_no}</div>
                    <div className="text-xs text-[#7A6E65]">{o.customer_name} · {formatDate(o.created_at)}</div>
                  </div>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                </div>
                <div className="mt-2 text-sm text-[#7A6E65]">{o.items.map((i) => `${i.name} x${i.quantity}`).join(", ")}</div>
                <div className="mt-2 flex items-center gap-3 text-sm flex-wrap">
                  <span className="font-extrabold text-[#D9531E]">{rupiah(o.total)}</span>
                  <span className="text-[#7A6E65]">{PAY_LABEL[o.payment_method]}</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${o.payment_status === "paid" ? "bg-[#059669]/15 text-[#059669]" : "bg-[#EAA122]/15 text-[#8a5a08]"}`}>{PAYSTATUS_LABEL[o.payment_status]}</span>
                </div>
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  {o.payment_status === "pending" && (
                    <button data-testid={`kasir-verify-payment-btn-${o.id}`} onClick={() => verifyPayment(o.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-[#059669] text-white hover:bg-[#047857]">
                      <CheckCircle2 size={15} /> Verifikasi Bayar
                    </button>
                  )}
                  <select data-testid={`kasir-status-select-${o.id}`} value={o.status} onChange={(e) => changeStatus(o.id, e.target.value)}
                    className="text-xs font-semibold border border-[#E6DBCF] rounded-lg px-2.5 py-2 outline-none bg-white">
                    {STATUS_FLOW.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    <option value="dibatalkan">Dibatalkan</option>
                  </select>
                  <a href={o.whatsapp_link} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-[#25D366] text-white hover:bg-[#1B9C4B]">
                    <MessageCircle size={15} /> WA
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
