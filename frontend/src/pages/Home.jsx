import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { Search, ArrowRight, Flame, Star, Clock } from "lucide-react";

const CATS = [
  { name: "Keripik", emoji: "Keripik" },
  { name: "Kerupuk", emoji: "Kerupuk" },
  { name: "Manisan", emoji: "Manisan" },
  { name: "Pedas", emoji: "Pedas" },
  { name: "Tradisional", emoji: "Tradisi" },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/products", { params: { featured: true } }).then((r) => setFeatured(r.data.slice(0, 8)));
    api.get("/products", { params: { sort: "latest" } }).then((r) => setLatest(r.data.slice(0, 8)));
  }, []);

  const doSearch = (e) => {
    e.preventDefault();
    navigate(`/produk?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="space-y-10 fade-up">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-[#251C17] text-white">
        <img src="https://images.unsplash.com/photo-1528751014936-863e6e7a319c?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"
          alt="cemilan" className="absolute inset-0 w-full h-full object-cover opacity-35" />
        <div className="relative px-6 sm:px-10 py-10 sm:py-16 max-w-xl">
          <span className="inline-block text-[11px] font-bold uppercase tracking-widest bg-[#EAA122] text-[#251C17] px-3 py-1 rounded-full mb-4">Camilan Rumahan Asli</span>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            Cemilan Renyah, <span className="text-[#EAA122]">Langsung</span> ke Rumahmu
          </h1>
          <p className="mt-3 text-white/80 text-sm sm:text-base">Keripik, kerupuk, manisan & camilan pedas favorit. Pesan mudah, bayar QRIS atau COD, dapat notifikasi WhatsApp.</p>
          <form onSubmit={doSearch} className="mt-6 flex items-center gap-2 bg-white rounded-2xl p-1.5 shadow-lg max-w-md">
            <Search size={18} className="ml-2 text-[#7A6E65]" />
            <input data-testid="search-input-product" value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Cari cemilan favorit..." className="flex-1 bg-transparent outline-none text-[#251C17] text-sm px-1" />
            <button className="bg-[#D9531E] hover:bg-[#B83F12] text-white text-sm font-semibold px-4 py-2 rounded-xl">Cari</button>
          </form>
        </div>
      </section>

      {/* Categories */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#251C17]">Kategori Cemilan</h2>
          <Link to="/produk" className="text-sm font-semibold text-[#D9531E] flex items-center gap-1 hover:gap-2 transition-all">Lihat semua <ArrowRight size={16} /></Link>
        </div>
        <div className="grid grid-cols-5 gap-3">
          {CATS.map((c) => (
            <button key={c.name} onClick={() => navigate(`/produk?cat=${c.name}`)}
              data-testid={`home-cat-${c.name.toLowerCase()}`}
              className="bg-white border border-[#E6DBCF] rounded-2xl p-3 sm:p-4 flex flex-col items-center gap-2 hover:border-[#D9531E] hover:-translate-y-1 transition-all">
              <span className="h-11 w-11 rounded-full bg-[#FDEEE8] flex items-center justify-center text-[#D9531E]"><Flame size={20} /></span>
              <span className="text-[11px] sm:text-sm font-semibold text-[#251C17]">{c.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Star size={20} className="text-[#EAA122]" />
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#251C17]">Produk Unggulan</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
          {featured.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* Latest */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <Clock size={20} className="text-[#D9531E]" />
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#251C17]">Produk Terbaru</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
          {latest.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </div>
  );
}
