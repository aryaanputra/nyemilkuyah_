import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiErrorDetail } from "@/lib/api";
import AuthShell from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("Konfirmasi password tidak cocok");
    if (form.password.length < 6) return setError("Password minimal 6 karakter");
    setLoading(true);
    try {
      await register({ name: form.name, email: form.email, whatsapp: form.whatsapp, password: form.password });
      toast.success("Registrasi berhasil!");
      navigate("/");
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally { setLoading(false); }
  };

  return (
    <AuthShell title="Daftar Akun" subtitle="Buat akun untuk mulai belanja cemilan.">
      <form onSubmit={submit} className="space-y-4">
        <div><Label>Nama Lengkap</Label><Input data-testid="register-name" value={form.name} onChange={set("name")} required className="mt-1 h-11" /></div>
        <div><Label>Email</Label><Input data-testid="register-email" type="email" value={form.email} onChange={set("email")} required className="mt-1 h-11" /></div>
        <div><Label>Nomor WhatsApp</Label><Input data-testid="register-whatsapp" value={form.whatsapp} onChange={set("whatsapp")} required placeholder="628xxxx" className="mt-1 h-11" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Password</Label><Input data-testid="register-password" type="password" value={form.password} onChange={set("password")} required className="mt-1 h-11" /></div>
          <div><Label>Konfirmasi</Label><Input data-testid="register-confirm" type="password" value={form.confirm} onChange={set("confirm")} required className="mt-1 h-11" /></div>
        </div>
        {error && <div data-testid="register-error" className="text-sm text-[#DC2626] bg-[#DC2626]/10 rounded-lg px-3 py-2">{error}</div>}
        <Button data-testid="register-submit" disabled={loading} className="w-full h-11 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] font-bold">
          {loading ? <Loader2 className="animate-spin" size={18} /> : "Daftar"}
        </Button>
      </form>
      <p className="mt-5 text-sm text-center text-[#7A6E65]">Sudah punya akun? <Link to="/login" className="font-semibold text-[#D9531E]">Masuk</Link></p>
    </AuthShell>
  );
}
