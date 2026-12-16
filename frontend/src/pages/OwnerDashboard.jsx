import React, { useEffect, useState } from "react";
import api, { formatApiErrorDetail } from "@/lib/api";
import StaffShell from "@/components/StaffShell";
import { rupiah, formatDate, STATUS_LABEL, STATUS_COLOR } from "@/lib/format";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Wallet, ShoppingCart, Users, Package, TrendingUp, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

const KPI = ({ icon: Icon, label, value, color }) => (
  <div className="bg-white border border-[#E6DBCF] rounded-2xl p-4">
    <div className="flex items-center gap-2 text-[#7A6E65] text-xs font-semibold uppercase tracking-wide">
      <span className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ background: color + "22", color }}><Icon size={16} /></span>
      {label}
    </div>
    <div className="mt-2 text-2xl font-extrabold text-[#251C17]">{value}</div>
  </div>
);

function UsersManager() {
  const [users, setUsers] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", password: "", role: "admin" });
  const load = () => api.get("/users").then((r) => setUsers(r.data));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = async () => {
    try { await api.post("/users", form); toast.success("Pengguna dibuat"); setOpen(false); setForm({ name: "", email: "", whatsapp: "", password: "", role: "admin" }); load(); }
    catch (e) { toast.error(formatApiErrorDetail(e.response?.data?.detail)); }
  };
  const del = async (id) => { if (!window.confirm("Hapus pengguna ini?")) return; await api.delete(`/users/${id}`); toast.success("Pengguna dihapus"); load(); };

  const roleColor = { owner: "text-[#D9531E]", admin: "text-[#EAA122]", kasir: "text-[#2563EB]", customer: "text-[#7A6E65]" };

  return (
    <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-[#251C17]">Kelola Pengguna</h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button data-testid="add-user-btn" size="sm" className="rounded-lg bg-[#D9531E] hover:bg-[#B83F12] gap-1"><Plus size={16} /> Tambah</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Tambah Pengguna</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Nama</Label><Input data-testid="user-name" value={form.name} onChange={set("name")} /></div>
              <div><Label>Email</Label><Input data-testid="user-email" type="email" value={form.email} onChange={set("email")} /></div>
              <div><Label>WhatsApp</Label><Input data-testid="user-whatsapp" value={form.whatsapp} onChange={set("whatsapp")} /></div>
              <div><Label>Password</Label><Input data-testid="user-password" type="text" value={form.password} onChange={set("password")} /></div>
              <div><Label>Role</Label>
                <select data-testid="user-role" value={form.role} onChange={set("role")} className="w-full mt-1 h-10 border border-[#E6DBCF] rounded-lg px-3 text-sm outline-none">
                  <option value="admin">Admin</option><option value="kasir">Kasir</option><option value="owner">Owner</option><option value="customer">Pelanggan</option>
                </select>
              </div>
            </div>
            <DialogFooter><Button data-testid="user-save" onClick={create} className="bg-[#D9531E] hover:bg-[#B83F12]">Simpan</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="space-y-2 max-h-96 overflow-auto no-scrollbar">
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between gap-2 border border-[#E6DBCF] rounded-xl p-3">
            <div className="min-w-0">
              <div className="font-semibold text-[#251C17] text-sm truncate">{u.name} <span className={`text-xs font-bold uppercase ml-1 ${roleColor[u.role]}`}>{u.role}</span></div>
              <div className="text-xs text-[#7A6E65] truncate">{u.email}</div>
            </div>
            <button data-testid={`delete-user-${u.id}`} onClick={() => del(u.id)} className="text-[#DC2626] hover:bg-[#DC2626]/10 h-8 w-8 rounded-lg flex items-center justify-center shrink-0"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OwnerDashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get("/dashboard/owner").then((r) => setD(r.data)); }, []);
  if (!d) return <StaffShell title="Dashboard Owner"><div className="py-10 text-center text-[#7A6E65]">Memuat...</div></StaffShell>;

  return (
    <StaffShell title="Dashboard Owner" subtitle="Ringkasan bisnis & analitik penjualan CemilanKu">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPI icon={Wallet} label="Total Penjualan" value={rupiah(d.total_sales)} color="#D9531E" />
        <KPI icon={ShoppingCart} label="Total Transaksi" value={d.total_transactions} color="#EAA122" />
        <KPI icon={Users} label="Pelanggan" value={d.total_customers} color="#2563EB" />
        <KPI icon={Package} label="Produk" value={d.total_products} color="#059669" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white border border-[#E6DBCF] rounded-2xl p-5">
          <h3 className="font-bold text-[#251C17] mb-4 flex items-center gap-2"><TrendingUp size={18} className="text-[#D9531E]" /> Grafik Penjualan (7 hari)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={d.sales_chart}>
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#D9531E" stopOpacity={0.4} /><stop offset="95%" stopColor="#D9531E" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6DBCF" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#7A6E65" }} />
              <YAxis tick={{ fontSize: 11, fill: "#7A6E65" }} tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)} />
              <Tooltip formatter={(v) => rupiah(v)} />
              <Area type="monotone" dataKey="total" stroke="#D9531E" strokeWidth={2.5} fill="url(#g)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
          <h3 className="font-bold text-[#251C17] mb-4">Produk Terlaris</h3>
          <div className="space-y-3">
            {d.top_products.map((p, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="h-7 w-7 rounded-lg bg-[#FDEEE8] text-[#D9531E] font-bold text-sm flex items-center justify-center">{i + 1}</span>
                <div className="flex-1 min-w-0"><div className="text-sm font-semibold text-[#251C17] truncate">{p.name}</div><div className="text-xs text-[#7A6E65]">{p.sold} terjual</div></div>
                <span className="text-sm font-bold text-[#059669]">{rupiah(p.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5">
          <h3 className="font-bold text-[#251C17] mb-4">Transaksi Terbaru</h3>
          <div className="space-y-2">
            {d.recent_orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-2 text-sm border-b border-[#E6DBCF] last:border-0 pb-2 last:pb-0">
                <div className="min-w-0"><div className="font-semibold text-[#251C17] truncate">#{o.order_no}</div><div className="text-xs text-[#7A6E65]">{o.customer_name}</div></div>
                <div className="text-right shrink-0"><div className="font-bold text-[#D9531E]">{rupiah(o.total)}</div><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLOR[o.status]}`}>{STATUS_LABEL[o.status]}</span></div>
              </div>
            ))}
            {d.recent_orders.length === 0 && <div className="text-sm text-[#7A6E65]">Belum ada transaksi.</div>}
          </div>
        </div>
        <UsersManager />
      </div>
    </StaffShell>
  );
}
