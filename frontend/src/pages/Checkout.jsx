import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { formatApiErrorDetail } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { rupiah } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { QrCode, Banknote, Store, Truck, Loader2 } from "lucide-react";

export default function Checkout() {
  const { items, total, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [delivery, setDelivery] = useState("ambil");
  const [payment, setPayment] = useState("qris");
  const [address, setAddress] = useState(user?.address || "");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  if (items.length === 0) {
    return <div className="py-20 text-center text-[#7A6E65]">Keranjang kosong. <button className="text-[#D9531E] font-semibold" onClick={() => navigate("/produk")}>Belanja dulu</button></div>;
  }

  const submit = async () => {
    if (delivery === "kirim" && !address.trim()) return toast.error("Alamat pengiriman wajib diisi");
    setLoading(true);
    try {
      const payload = {
        items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
        payment_method: payment, delivery_method: delivery, address, note,
      };
      const { data } = await api.post("/orders", payload);
      clear();
      toast.success("Pesanan berhasil dibuat!");
      navigate(`/pesanan/${data.id}?new=1`);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-up max-w-4xl mx-auto">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#251C17] mb-5">Checkout</h1>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Pemesan */}
          <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
            <h3 className="font-bold text-[#251C17] mb-3">Data Pemesan</h3>
            <div className="text-sm space-y-1 text-[#7A6E65]">
              <div><span className="font-semibold text-[#251C17]">{user?.name}</span></div>
              <div>{user?.email}</div>
              <div>WhatsApp: {user?.whatsapp || "-"}</div>
            </div>
          </div>

          {/* Metode Ambil */}
          <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
            <h3 className="font-bold text-[#251C17] mb-3">Metode Pengambilan</h3>
            <div className="grid grid-cols-2 gap-3">
              {[{ k: "ambil", label: "Ambil di Toko", icon: Store }, { k: "kirim", label: "Kirim ke Alamat", icon: Truck }].map(({ k, label, icon: Icon }) => (
                <button key={k} data-testid={`delivery-${k}`} onClick={() => setDelivery(k)}
                  className={`flex items-center gap-2 p-3 rounded-xl border-2 text-sm font-semibold transition-colors ${delivery === k ? "border-[#D9531E] bg-[#FDEEE8] text-[#D9531E]" : "border-[#E6DBCF] text-[#7A6E65]"}`}>
                  <Icon size={18} /> {label}
                </button>
              ))}
            </div>
            {delivery === "kirim" && (
              <div className="mt-3">
                <Label className="text-xs">Alamat Pengiriman</Label>
                <Textarea data-testid="checkout-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Masukkan alamat lengkap..." className="mt-1" />
              </div>
            )}
          </div>

          {/* Pembayaran */}
          <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
            <h3 className="font-bold text-[#251C17] mb-3">Metode Pembayaran</h3>
            <div className="space-y-3">
              <button data-testid="payment-method-qris" onClick={() => setPayment("qris")}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-colors ${payment === "qris" ? "border-[#D9531E] bg-[#FDEEE8]" : "border-[#E6DBCF]"}`}>
                <span className="h-10 w-10 rounded-lg bg-[#251C17] text-white flex items-center justify-center"><QrCode size={20} /></span>
                <div><div className="font-semibold text-[#251C17]">QRIS</div><div className="text-xs text-[#7A6E65]">Scan & bayar via e-wallet / m-banking</div></div>
              </button>
              <button data-testid="payment-method-cod" onClick={() => setPayment("cod")}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-colors ${payment === "cod" ? "border-[#D9531E] bg-[#FDEEE8]" : "border-[#E6DBCF]"}`}>
                <span className="h-10 w-10 rounded-lg bg-[#059669] text-white flex items-center justify-center"><Banknote size={20} /></span>
                <div><div className="font-semibold text-[#251C17]">COD / Bayar di Tempat</div><div className="text-xs text-[#7A6E65]">Bayar tunai saat pesanan diterima/diambil</div></div>
              </button>
            </div>
            <div className="mt-3">
              <Label className="text-xs">Catatan (opsional)</Label>
              <Input data-testid="checkout-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: jangan terlalu pedas" className="mt-1" />
            </div>
          </div>
        </div>

        {/* Ringkasan */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5 sticky top-20">
            <h3 className="font-bold text-lg text-[#251C17] mb-4">Ringkasan Pesanan</h3>
            <div className="space-y-2 max-h-48 overflow-auto no-scrollbar mb-3">
              {items.map((i) => (
                <div key={i.product_id} className="flex justify-between text-sm">
                  <span className="text-[#7A6E65] line-clamp-1 mr-2">{i.name} x{i.quantity}</span>
                  <span className="font-semibold shrink-0">{rupiah(i.price * i.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-[#E6DBCF] pt-3 flex justify-between items-center">
              <span className="font-bold text-[#251C17]">Total</span>
              <span className="font-extrabold text-xl text-[#D9531E]">{rupiah(total)}</span>
            </div>
            <Button data-testid="checkout-submit-btn" onClick={submit} disabled={loading} className="mt-5 w-full h-12 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] text-base font-bold">
              {loading ? <Loader2 className="animate-spin" size={18} /> : "Konfirmasi Pesanan"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
