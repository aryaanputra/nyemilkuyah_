import React, { useEffect, useState } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import StaffShell from "@/components/StaffShell";
import OrdersManager from "@/components/OrdersManager";
import { rupiah } from "@/lib/format";
import { Package, Tags, ShoppingCart, AlertTriangle, Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

const empty = { name: "", description: "", price: "", stock: "", category: "", image: "", spicy_level: 0, weight: "", featured: false };

export default function AdminDashboard() {
  const [tab, setTab] = useState("produk");
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [cats, setCats] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [newCat, setNewCat] = useState("");

  const loadStats = () => api.get("/dashboard/admin").then((r) => setStats(r.data));
  const loadProducts = () => api.get("/products").then((r) => setProducts(r.data));
  const loadCats = () => api.get("/categories").then((r) => setCats(r.data));
  useEffect(() => { loadStats(); loadProducts(); loadCats(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const openNew = () => { setEditing(null); setForm({ ...empty, category: cats[0]?.name || "" }); setOpen(true); };
  const openEdit = (p) => { setEditing(p); setForm({ ...p, price: String(p.price), stock: String(p.stock) }); setOpen(true); };

  const save = async () => {
    const payload = { ...form, price: Number(form.price), stock: Number(form.stock), spicy_level: Number(form.spicy_level), featured: !!form.featured };
    try {
      if (editing) await api.put(`/products/${editing.id}`, payload);
      else await api.post("/products", payload);
      toast.success("Produk disimpan"); setOpen(false); loadProducts(); loadStats();
    } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };
  const delProduct = async (id) => { if (!window.confirm("Hapus produk?")) return; await api.delete(`/products/${id}`); toast.success("Produk dihapus"); loadProducts(); loadStats(); };
  const addCat = async () => { if (!newCat.trim()) return; try { await api.post("/categories", { name: newCat }); setNewCat(""); loadCats(); loadStats(); toast.success("Kategori ditambah"); } catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); } };
  const delCat = async (id) => { await api.delete(`/categories/${id}`); loadCats(); loadStats(); };

  const KPI = ({ icon: Icon, label, value, color }) => (
    <div className="bg-white border border-[#E6DBCF] rounded-2xl p-4">
      <div className="flex items-center gap-2 text-[#7A6E65] text-xs font-semibold uppercase"><span className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: color + "22", color }}><Icon size={16} /></span>{label}</div>
      <div className="mt-2 text-2xl font-extrabold text-[#251C17]">{value}</div>
    </div>
  );

  const TABS = [["produk", "Produk"], ["kategori", "Kategori"], ["pesanan", "Pesanan"]];

  return (
    <StaffShell title="Dashboard Admin" subtitle="Kelola produk, kategori & pesanan"
      tabs={
        <div className="flex gap-2 mb-6">
          {TABS.map(([k, l]) => (
            <button key={k} data-testid={`admin-tab-${k}`} onClick={() => setTab(k)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${tab === k ? "bg-[#D9531E] text-white" : "bg-white border border-[#E6DBCF] text-[#7A6E65]"}`}>{l}</button>
          ))}
        </div>
      }>
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <KPI icon={Package} label="Produk" value={stats.total_products} color="#D9531E" />
          <KPI icon={Tags} label="Kategori" value={stats.total_categories} color="#EAA122" />
          <KPI icon={ShoppingCart} label="Pesanan" value={stats.total_orders} color="#2563EB" />
          <KPI icon={AlertTriangle} label="Stok Rendah" value={stats.low_stock.length} color="#DC2626" />
        </div>
      )}

      {tab === "produk" && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-[#251C17]">Daftar Produk</h3>
            <Button data-testid="admin-add-product-btn" onClick={openNew} className="rounded-lg bg-[#D9531E] hover:bg-[#B83F12] gap-1"><Plus size={16} /> Tambah Produk</Button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {products.map((p) => (
              <div key={p.id} data-testid={`admin-product-${p.id}`} className="bg-white border border-[#E6DBCF] rounded-2xl p-3 flex gap-3">
                <div className="h-16 w-16 rounded-xl overflow-hidden bg-[#F4EDE4] shrink-0">{p.image && <img src={p.image} alt={p.name} className="w-full h-full object-cover" />}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-[#251C17] line-clamp-1">{p.name}</div>
                  <div className="text-[#D9531E] font-bold text-sm">{rupiah(p.price)}</div>
                  <div className={`text-xs ${p.stock < 10 ? "text-[#DC2626] font-semibold" : "text-[#7A6E65]"}`}>Stok: {p.stock}</div>
                  <div className="mt-1.5 flex gap-1.5">
                    <button data-testid={`admin-edit-product-${p.id}`} onClick={() => openEdit(p)} className="text-xs px-2 py-1 rounded-lg bg-[#F4EDE4] text-[#251C17] flex items-center gap-1"><Pencil size={12} /> Edit</button>
                    <button data-testid={`admin-delete-product-${p.id}`} onClick={() => delProduct(p.id)} className="text-xs px-2 py-1 rounded-lg bg-[#DC2626]/10 text-[#DC2626] flex items-center gap-1"><Trash2 size={12} /> Hapus</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "kategori" && (
        <div className="max-w-lg">
          <div className="flex gap-2 mb-4">
            <Input data-testid="new-category-input" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Nama kategori baru" />
            <Button data-testid="add-category-btn" onClick={addCat} className="rounded-lg bg-[#D9531E] hover:bg-[#B83F12] shrink-0">Tambah</Button>
          </div>
          <div className="space-y-2">
            {cats.map((c) => (
              <div key={c.id} className="flex items-center justify-between bg-white border border-[#E6DBCF] rounded-xl p-3">
                <span className="font-semibold text-[#251C17]">{c.name}</span>
                <button data-testid={`delete-category-${c.id}`} onClick={() => delCat(c.id)} className="text-[#DC2626] hover:bg-[#DC2626]/10 h-8 w-8 rounded-lg flex items-center justify-center"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "pesanan" && <OrdersManager role="admin" />}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Produk" : "Tambah Produk"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Nama Produk</Label><Input data-testid="product-form-name" value={form.name} onChange={set("name")} /></div>
            <div><Label>Deskripsi</Label><Textarea data-testid="product-form-desc" value={form.description} onChange={set("description")} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Harga (Rp)</Label><Input data-testid="product-form-price" type="number" value={form.price} onChange={set("price")} /></div>
              <div><Label>Stok</Label><Input data-testid="product-form-stock" type="number" value={form.stock} onChange={set("stock")} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Kategori</Label>
                <select data-testid="product-form-category" value={form.category} onChange={set("category")} className="w-full mt-1 h-10 border border-[#E6DBCF] rounded-lg px-3 text-sm outline-none">
                  {cats.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div><Label>Berat</Label><Input data-testid="product-form-weight" value={form.weight} onChange={set("weight")} placeholder="150gr" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Level Pedas (0-5)</Label><Input data-testid="product-form-spicy" type="number" min="0" max="5" value={form.spicy_level} onChange={set("spicy_level")} /></div>
              <div className="flex items-end"><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} data-testid="product-form-featured" /> Produk Unggulan</label></div>
            </div>
            <div><Label>URL Gambar</Label><Input data-testid="product-form-image" value={form.image} onChange={set("image")} placeholder="https://..." /></div>
          </div>
          <DialogFooter><Button data-testid="product-form-save" onClick={save} className="bg-[#D9531E] hover:bg-[#B83F12]">Simpan</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </StaffShell>
  );
}
