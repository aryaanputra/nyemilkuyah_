import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { Search } from "lucide-react";

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(params.get("q") || "");
  const cat = params.get("cat") || "all";
  const sort = params.get("sort") || "latest";

  useEffect(() => { api.get("/categories").then((r) => setCats(r.data)); }, []);

  useEffect(() => {
    setLoading(true);
    api.get("/products", { params: { search: params.get("q") || undefined, category: cat, sort } })
      .then((r) => setProducts(r.data))
      .finally(() => setLoading(false));
  }, [params]);

  const update = (key, val) => {
    const next = new URLSearchParams(params);
    if (!val || val === "all") next.delete(key); else next.set(key, val);
    setParams(next);
  };

  const onSearch = (e) => { e.preventDefault(); update("q", q); };

  return (
    <div className="space-y-5 fade-up">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#251C17]">Semua Produk</h1>

      <form onSubmit={onSearch} className="flex items-center gap-2 bg-white rounded-2xl p-1.5 border border-[#E6DBCF] max-w-xl">
        <Search size={18} className="ml-2 text-[#7A6E65]" />
        <input data-testid="search-input-product" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Cari produk..." className="flex-1 bg-transparent outline-none text-sm px-1" />
        <button className="bg-[#D9531E] hover:bg-[#B83F12] text-white text-sm font-semibold px-4 py-2 rounded-xl">Cari</button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <button data-testid="category-filter-all" onClick={() => update("cat", "all")}
          className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors ${cat === "all" ? "bg-[#D9531E] text-white border-[#D9531E]" : "bg-white text-[#7A6E65] border-[#E6DBCF] hover:border-[#D9531E]"}`}>
          Semua
        </button>
        {cats.map((c) => (
          <button key={c.id} data-testid={`category-filter-${c.slug}`} onClick={() => update("cat", c.name)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors ${cat === c.name ? "bg-[#D9531E] text-white border-[#D9531E]" : "bg-white text-[#7A6E65] border-[#E6DBCF] hover:border-[#D9531E]"}`}>
            {c.name}
          </button>
        ))}
        <select data-testid="sort-select" value={sort} onChange={(e) => update("sort", e.target.value)}
          className="ml-auto bg-white border border-[#E6DBCF] rounded-full text-sm font-semibold px-3 py-1.5 outline-none">
          <option value="latest">Terbaru</option>
          <option value="popular">Terpopuler</option>
          <option value="price_asc">Harga Termurah</option>
          <option value="price_desc">Harga Termahal</option>
        </select>
      </div>

      {loading ? (
        <div className="py-16 text-center text-[#7A6E65]">Memuat produk...</div>
      ) : products.length === 0 ? (
        <div className="py-16 text-center text-[#7A6E65]">Produk tidak ditemukan.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
