import React from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { Home, ShoppingBag, ShoppingCart, ReceiptText, User, Cookie, LayoutDashboard } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

const nav = [
  { to: "/", label: "Beranda", icon: Home, testid: "nav-beranda" },
  { to: "/produk", label: "Produk", icon: ShoppingBag, testid: "nav-produk" },
  { to: "/keranjang", label: "Keranjang", icon: ShoppingCart, testid: "nav-keranjang" },
  { to: "/pesanan", label: "Pesanan", icon: ReceiptText, testid: "nav-pesanan" },
  { to: "/profil", label: "Profil", icon: User, testid: "nav-profil" },
];

export default function Layout() {
  const { count } = useCart();
  const { user } = useAuth();
  const loc = useLocation();
  const navigate = useNavigate();
  const isActive = (to) => (to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(to));
  const staff = user && user.role && user.role !== "customer";

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-20 md:pb-0">
      {/* Top header */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#FAF6F0]/90 border-b border-[#E6DBCF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0" data-testid="brand-logo">
            <span className="h-9 w-9 rounded-xl bg-[#D9531E] flex items-center justify-center text-white"><Cookie size={20} /></span>
            <span className="font-extrabold text-lg tracking-tight text-[#251C17]">Cemilan<span className="text-[#D9531E]">Ku</span></span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {nav.map((n) => (
              <Link key={n.to} to={n.to} data-testid={`${n.testid}-desktop`}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition-colors ${isActive(n.to) ? "bg-[#FDEEE8] text-[#D9531E]" : "text-[#7A6E65] hover:text-[#251C17]"}`}>
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {staff && (
              <button onClick={() => navigate(`/dashboard/${user.role === "owner" ? "owner" : user.role}`)}
                data-testid="go-dashboard-btn"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg bg-[#251C17] text-white hover:bg-black">
                <LayoutDashboard size={15} /> Dashboard
              </button>
            )}
            <Link to="/keranjang" data-testid="cart-drawer-toggle" className="relative h-10 w-10 rounded-xl bg-white border border-[#E6DBCF] flex items-center justify-center hover:border-[#D9531E]">
              <ShoppingCart size={19} className="text-[#251C17]" />
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-[#D9531E] text-white text-[11px] font-bold flex items-center justify-center">{count}</span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        <Outlet />
      </main>

      {/* Floating WhatsApp */}
      <a href="https://wa.me/6281387299788" target="_blank" rel="noreferrer" data-testid="floating-wa"
        className="fixed right-4 bottom-24 md:bottom-6 z-40 h-14 w-14 rounded-full bg-[#25D366] shadow-lg shadow-[#25D366]/40 flex items-center justify-center hover:scale-105 transition-transform">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="white"><path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.945C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.83 9.83 0 001.51 5.26l-.999 3.648 3.743-.982zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.767.967-.94 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.15-.172.198-.296.298-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.71.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
      </a>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E6DBCF]">
        <div className="grid grid-cols-5">
          {nav.map((n) => {
            const Icon = n.icon;
            const active = isActive(n.to);
            return (
              <Link key={n.to} to={n.to} data-testid={n.testid}
                className={`relative flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-semibold ${active ? "text-[#D9531E]" : "text-[#7A6E65]"}`}>
                <span className="relative">
                  <Icon size={21} />
                  {n.to === "/keranjang" && count > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 h-4 min-w-4 px-1 rounded-full bg-[#D9531E] text-white text-[9px] font-bold flex items-center justify-center">{count}</span>
                  )}
                </span>
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
