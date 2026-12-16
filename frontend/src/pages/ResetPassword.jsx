import React, { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import api, { formatApiErrorDetail } from "@/lib/api";
import AuthShell from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) return setError("Konfirmasi password tidak cocok");
    if (password.length < 6) return setError("Password minimal 6 karakter");
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      toast.success("Password berhasil diubah. Silakan login.");
      navigate("/login");
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail));
    } finally { setLoading(false); }
  };

  return (
    <AuthShell title="Reset Password" subtitle="Buat password baru untuk akun Anda.">
      {!token ? (
        <div className="text-sm text-[#DC2626] bg-[#DC2626]/10 rounded-lg px-3 py-3">Tautan tidak valid. <Link to="/forgot-password" className="font-semibold underline">Minta tautan baru</Link></div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Password Baru</Label><Input data-testid="reset-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 h-11" /></div>
          <div><Label>Konfirmasi Password</Label><Input data-testid="reset-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required className="mt-1 h-11" /></div>
          {error && <div className="text-sm text-[#DC2626] bg-[#DC2626]/10 rounded-lg px-3 py-2">{error}</div>}
          <Button data-testid="reset-submit" disabled={loading} className="w-full h-11 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] font-bold">
            {loading ? <Loader2 className="animate-spin" size={18} /> : "Simpan Password Baru"}
          </Button>
          <p className="text-sm text-center text-[#7A6E65]"><Link to="/login" className="font-semibold text-[#D9531E]">Kembali ke login</Link></p>
        </form>
      )}
    </AuthShell>
  );
}
