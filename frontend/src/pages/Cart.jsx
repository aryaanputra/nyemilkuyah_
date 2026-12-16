import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { rupiah } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight } from "lucide-react";

export default function Cart() {
  const { items, setQty, remove, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const checkout = () => {
    if (!user) return navigate("/login?next=/checkout");
    navigate("/checkout");
  };

  if (items.length === 0) {
    return (
      <div className="py-20 text-center fade-up">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-[#FDEEE8] flex items-center justify-center text-[#D9531E] mb-4"><ShoppingCart size={30} /></div>
        <h2 className="text-xl font-bold text-[#251C17]">Keranjang masih kosong</h2>
        <p className="text-[#7A6E65] mt-1">Yuk pilih cemilan favoritmu!</p>
        <Link to="/produk"><Button className="mt-5 rounded-xl bg-[#D9531E] hover:bg-[#B83F12]">Belanja Sekarang</Button></Link>
      </div>
    );
  }

  return (
    <div className="fade-up">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#251C17] mb-5">Keranjang Belanja</h1>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {items.map((i) => (
            <div key={i.product_id} data-testid={`cart-item-${i.product_id}`} className="bg-white border border-[#E6DBCF] rounded-2xl p-3 flex gap-3 items-center">
              <div className="h-20 w-20 rounded-xl overflow-hidden bg-[#F4EDE4] shrink-0">
                {i.image && <img src={i.image} alt={i.name} className="w-full h-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[#251C17] line-clamp-1">{i.name}</div>
                <div className="text-[#D9531E] font-bold text-sm mt-0.5">{rupiah(i.price)}</div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex items-center bg-[#F4EDE4] rounded-lg">
                    <button data-testid={`cart-item-qty-minus-${i.product_id}`} onClick={() => setQty(i.product_id, i.quantity - 1)} className="h-8 w-8 flex items-center justify-center"><Minus size={15} /></button>
                    <span className="w-8 text-center text-sm font-bold">{i.quantity}</span>
                    <button data-testid={`cart-item-qty-plus-${i.product_id}`} onClick={() => setQty(i.product_id, i.quantity + 1)} className="h-8 w-8 flex items-center justify-center"><Plus size={15} /></button>
                  </div>
                  <button data-testid={`cart-item-remove-${i.product_id}`} onClick={() => remove(i.product_id)} className="text-[#DC2626] hover:bg-[#DC2626]/10 h-8 w-8 rounded-lg flex items-center justify-center"><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="font-extrabold text-[#251C17] text-sm sm:text-base shrink-0">{rupiah(i.price * i.quantity)}</div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5 sticky top-20">
            <h3 className="font-bold text-lg text-[#251C17] mb-4">Ringkasan Belanja</h3>
            <div className="flex justify-between text-sm mb-2"><span className="text-[#7A6E65]">Subtotal</span><span className="font-semibold">{rupiah(total)}</span></div>
            <div className="flex justify-between text-sm mb-4"><span className="text-[#7A6E65]">Ongkir</span><span className="font-semibold text-[#059669]">Dihitung saat checkout</span></div>
            <div className="border-t border-[#E6DBCF] pt-3 flex justify-between items-center">
              <span className="font-bold text-[#251C17]">Total</span>
              <span className="font-extrabold text-xl text-[#D9531E]" data-testid="cart-total">{rupiah(total)}</span>
            </div>
            <Button data-testid="cart-checkout-btn" onClick={checkout} className="mt-5 w-full h-12 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] text-base font-bold gap-2">
              Checkout <ArrowRight size={18} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
