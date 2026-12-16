import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { rupiah, formatDate, STATUS_LABEL, STATUS_COLOR } from "@/lib/format";
import { ReceiptText, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OrderHistory() {
  const [orders, setOrders] = useState(null);

  useEffect(() => { api.get("/orders").then((r) => setOrders(r.data)); }, []);

  if (orders === null) return <div className="py-16 text-center text-[#7A6E65]">Memuat...</div>;

  return (
    <div className="fade-up max-w-3xl mx-auto">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#251C17] mb-5">Riwayat Pesanan</h1>
      {orders.length === 0 ? (
        <div className="py-16 text-center">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-[#FDEEE8] flex items-center justify-center text-[#D9531E] mb-4"><ReceiptText size={28} /></div>
          <p className="text-[#7A6E65]">Belum ada pesanan.</p>
          <Link to="/produk"><Button className="mt-4 rounded-xl bg-[#D9531E] hover:bg-[#B83F12]">Mulai Belanja</Button></Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} to={`/pesanan/${o.id}`} data-testid={`order-row-${o.id}`}
              className="block bg-white border border-[#E6DBCF] rounded-2xl p-4 hover:border-[#D9531E] transition-colors">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <div className="font-bold text-[#251C17]">#{o.order_no}</div>
                  <div className="text-xs text-[#7A6E65]">{formatDate(o.created_at)}</div>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span>
              </div>
              <div className="mt-2 text-sm text-[#7A6E65] line-clamp-1">
                {o.items.map((i) => `${i.name} x${i.quantity}`).join(", ")}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-extrabold text-[#D9531E]">{rupiah(o.total)}</span>
                <ChevronRight size={18} className="text-[#7A6E65]" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
