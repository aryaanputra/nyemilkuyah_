import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { rupiah } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { Flame, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProductCard({ product }) {
  const { add } = useCart();
  const navigate = useNavigate();
  const out = product.stock <= 0;

  return (
    <div
      data-testid={`product-card-${product.id}`}
      className="group bg-white rounded-2xl border border-[#E6DBCF] overflow-hidden flex flex-col transition-all duration-300 hover:shadow-[0_12px_30px_-12px_rgba(217,83,30,0.35)] hover:-translate-y-1"
    >
      <button onClick={() => navigate(`/produk/${product.id}`)} className="relative block aspect-square overflow-hidden bg-[#F4EDE4]">
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl text-[#C9BBAD]">CemilanKu</div>
        )}
        {product.featured && (
          <span className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-[#EAA122] text-white shadow">Unggulan</span>
        )}
        {product.spicy_level > 0 && (
          <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-1 rounded-full bg-[#D9531E] text-white shadow">
            <Flame size={11} /> {product.spicy_level}
          </span>
        )}
        {out && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="text-white font-bold text-sm">Stok Habis</span>
          </div>
        )}
      </button>

      <div className="p-3 flex flex-col flex-1">
        <Link to={`/produk/${product.id}`} className="font-semibold text-sm sm:text-base text-[#251C17] leading-snug line-clamp-2 hover:text-[#D9531E]">
          {product.name}
        </Link>
        <div className="mt-1 text-xs text-[#7A6E65]">Stok: {product.stock} · {product.weight || "-"}</div>
        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <span className="font-extrabold text-[#D9531E] text-sm sm:text-base">{rupiah(product.price)}</span>
          <Button
            data-testid={`add-to-cart-btn-${product.id}`}
            disabled={out}
            onClick={() => add(product, 1)}
            size="icon"
            className="h-9 w-9 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] shrink-0"
          >
            <Plus size={18} />
          </Button>
        </div>
      </div>
    </div>
  );
}
