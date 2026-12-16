import React, { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import api from "@/lib/api";
import { rupiah, formatDate, STATUS_LABEL, PAY_LABEL, PAYSTATUS_LABEL } from "@/lib/format";
import StatusStepper from "@/components/StatusStepper";
import { Button } from "@/components/ui/button";
import { QrCode, Copy, MessageCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function OrderTracker() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const isNew = params.get("new") === "1";
  const [order, setOrder] = useState(null);

  const load = () => api.get(`/orders/${id}`).then((r) => setOrder(r.data)).catch(() => setOrder(false));
  useEffect(() => { load(); }, [id]);

  if (order === null) return <div className="py-16 text-center text-[#7A6E65]">Memuat...</div>;
  if (order === false) return <div className="py-16 text-center text-[#7A6E65]">Pesanan tidak ditemukan.</div>;

  return (
    <div className="fade-up max-w-3xl mx-auto space-y-5">
      {isNew && (
        <div className="rounded-2xl bg-[#059669]/10 border border-[#059669]/30 p-4 flex items-center gap-3">
          <CheckCircle2 className="text-[#059669]" />
          <div className="text-sm"><span className="font-bold text-[#059669]">Pesanan berhasil dibuat!</span> <span className="text-[#7A6E65]">Selesaikan pembayaran & kirim konfirmasi ke WhatsApp.</span></div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs text-[#7A6E65]">Nomor Pesanan</div>
          <div className="font-extrabold text-xl text-[#251C17]">#{order.order_no}</div>
          <div className="text-xs text-[#7A6E65] mt-0.5">{formatDate(order.created_at)}</div>
        </div>
        <Link to="/pesanan" className="text-sm font-semibold text-[#D9531E]">Riwayat Pesanan</Link>
      </div>

      {/* QRIS panel */}
      {order.payment_method === "qris" && order.payment_status === "pending" && (
        <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
          <h3 className="font-bold text-[#251C17] mb-3 flex items-center gap-2"><QrCode size={18} /> Pembayaran QRIS</h3>
          <div className="flex flex-col items-center">
            <div className="rounded-xl bg-white p-2 border border-[#E6DBCF]">
              <img alt="QRIS NyemilkuyAh" className="w-full max-w-[280px] h-auto" src="/qris.png" />
            </div>
            <div className="mt-3 text-2xl font-extrabold text-[#D9531E]">{rupiah(order.total)}</div>
            <p className="text-xs text-[#7A6E65] mt-1 text-center">Scan QRIS di atas dengan aplikasi e-wallet / m-banking Anda. Pembayaran akan diverifikasi oleh kasir.</p>
          </div>
        </div>
      )}
      {order.payment_method === "cod" && order.payment_status === "pending" && (
        <div className="rounded-2xl bg-[#EAA122]/10 border border-[#EAA122]/30 p-4 text-sm text-[#8a5a08] font-medium">
          Metode COD dipilih. Siapkan uang tunai <b>{rupiah(order.total)}</b> saat pesanan diterima/diambil.
        </div>
      )}

      {/* Status */}
      <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
        <h3 className="font-bold text-[#251C17] mb-4">Status Pesanan</h3>
        <StatusStepper status={order.status} />
      </div>

      {/* WA notify */}
      <a href={order.whatsapp_link} target="_blank" rel="noreferrer" data-testid="whatsapp-notify-btn"
        className="flex items-center justify-center gap-2 h-12 rounded-xl bg-[#25D366] hover:bg-[#1B9C4B] text-white font-bold transition-colors">
        <MessageCircle size={20} /> Kirim Konfirmasi via WhatsApp
      </a>

      {/* Items */}
      <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
        <h3 className="font-bold text-[#251C17] mb-3">Detail Produk</h3>
        <div className="space-y-2">
          {order.items.map((it, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <span className="text-[#7A6E65]">{it.name} x{it.quantity}</span>
              <span className="font-semibold">{rupiah(it.subtotal)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-[#E6DBCF] mt-3 pt-3 space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-[#7A6E65]">Metode Bayar</span><span className="font-semibold">{PAY_LABEL[order.payment_method]}</span></div>
          <div className="flex justify-between"><span className="text-[#7A6E65]">Status Bayar</span><span className="font-semibold">{PAYSTATUS_LABEL[order.payment_status]}</span></div>
          <div className="flex justify-between"><span className="text-[#7A6E65]">Pengambilan</span><span className="font-semibold">{order.delivery_method === "kirim" ? "Dikirim" : "Diambil di toko"}</span></div>
          <div className="flex justify-between items-center pt-1"><span className="font-bold text-[#251C17]">Total</span><span className="font-extrabold text-lg text-[#D9531E]">{rupiah(order.total)}</span></div>
        </div>
      </div>
    </div>
  );
}
