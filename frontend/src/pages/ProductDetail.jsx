import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { rupiah } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Flame, ArrowLeft, ShoppingCart } from "lucide-react";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const [p, setP] = useState(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    api.get(`/products/${id}`).then((r) => setP(r.data)).catch(() => setP(false));
  }, [id]);

  if (p === null) return <div className="py-16 text-center text-[#7A6E65]">Memuat...</div>;
  if (p === false) return <div className="py-16 text-center text-[#7A6E65]">Produk tidak ditemukan.</div>;
  const out = p.stock <= 0;

  return (
    <div className="fade-up">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7A6E65] hover:text-[#251C17] mb-5">
        <ArrowLeft size={17} /> Kembali
      </button>
      <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
        <div className="rounded-3xl overflow-hidden bg-[#F4EDE4] aspect-square">
          {p.image && <img src={p.image} alt={p.name} className="w-full h-full object-cover" />}
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D9531E] bg-[#FDEEE8] px-2.5 py-1 rounded-full">{p.category}</span>
            {p.spicy_level > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-white bg-[#D9531E] px-2 py-1 rounded-full"><Flame size={12} /> Level {p.spicy_level}</span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#251C17]">{p.name}</h1>
          <div className="mt-2 text-3xl font-extrabold text-[#D9531E]">{rupiah(p.price)}</div>
          <p className="mt-4 text-[#7A6E65] leading-relaxed text-sm sm:text-base">{p.description}</p>
          <div className="mt-4 flex gap-6 text-sm">
            <div><span className="text-[#7A6E65]">Berat: </span><span className="font-semibold text-[#251C17]">{p.weight || "-"}</span></div>
            <div><span className="text-[#7A6E65]">Stok: </span><span className={`font-semibold ${out ? "text-[#DC2626]" : "text-[#251C17]"}`}>{p.stock}</span></div>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center bg-white border border-[#E6DBCF] rounded-xl">
              <button data-testid="detail-qty-minus" onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-11 w-11 flex items-center justify-center text-[#251C17] hover:text-[#D9531E]"><Minus size={18} /></button>
              <span className="w-10 text-center font-bold" data-testid="detail-qty-value">{qty}</span>
              <button data-testid="detail-qty-plus" onClick={() => setQty((q) => Math.min(p.stock, q + 1))} className="h-11 w-11 flex items-center justify-center text-[#251C17] hover:text-[#D9531E]"><Plus size={18} /></button>
            </div>
          </div>

          <Button data-testid="detail-add-to-cart" disabled={out} onClick={() => add(p, qty)}
            className="mt-5 h-12 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] text-base font-bold gap-2">
            <ShoppingCart size={19} /> {out ? "Stok Habis" : "Tambah ke Keranjang"}
          </Button>
        </div>
      </div>
    </div>
  );
}
