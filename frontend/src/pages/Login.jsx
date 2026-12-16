import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiErrorDetail } from "@/lib/api";
import { HOME_BY_ROLE } from "@/components/ProtectedRoute";
import AuthShell from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setLoading(true);
    try {
      const u = await login(email, password);
      const next = params.get("next");
      navigate(next || HOME_BY_ROLE[u.role] || "/");
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally { setLoading(false); }
  };

  return (
    <AuthShell title="Masuk Akun" subtitle="Selamat datang kembali di CemilanKu!">
      <form onSubmit={submit} className="space-y-4">
        <div><Label>Email</Label><Input data-testid="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 h-11" placeholder="email@contoh.com" /></div>
        <div>
          <div className="flex items-center justify-between"><Label>Password</Label><Link to="/forgot-password" className="text-xs font-semibold text-[#D9531E]">Lupa password?</Link></div>
          <Input data-testid="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 h-11" placeholder="••••••••" />
        </div>
        {error && <div data-testid="login-error" className="text-sm text-[#DC2626] bg-[#DC2626]/10 rounded-lg px-3 py-2">{error}</div>}
        <Button data-testid="login-submit" disabled={loading} className="w-full h-11 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] font-bold">
          {loading ? <Loader2 className="animate-spin" size={18} /> : "Masuk"}
        </Button>
      </form>
      <p className="mt-5 text-sm text-center text-[#7A6E65]">Belum punya akun? <Link to="/register" className="font-semibold text-[#D9531E]">Daftar sekarang</Link></p>
      <div className="mt-5 rounded-xl bg-[#F4EDE4] p-3 text-xs text-[#7A6E65] space-y-0.5">
        <div className="font-semibold text-[#251C17]">Akun demo:</div>
        <div>Owner: owner@cemilanku.id / owner123</div>
        <div>Admin: admin@cemilanku.id / admin123</div>
        <div>Kasir: kasir@cemilanku.id / kasir123</div>
        <div>Pelanggan: budi@example.com / budi123</div>
      </div>
    </AuthShell>
  );
}
