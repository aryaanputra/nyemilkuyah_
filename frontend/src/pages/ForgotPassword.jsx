import React, { useState } from "react";
import { Link } from "react-router-dom";
import api, { formatApiErrorDetail } from "@/lib/api";
import AuthShell from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, MailCheck } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail));
    } finally { setLoading(false); }
  };

  return (
    <AuthShell title="Lupa Password" subtitle="Masukkan email untuk menerima tautan reset.">
      {sent ? (
        <div className="text-center py-6">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-[#059669]/15 text-[#059669] flex items-center justify-center mb-4"><MailCheck size={28} /></div>
          <p className="text-[#251C17] font-semibold">Jika email terdaftar, tautan reset telah dikirim.</p>
          <p className="text-sm text-[#7A6E65] mt-1">Cek kotak masuk email Anda.</p>
          <Link to="/login" className="inline-block mt-5 text-sm font-semibold text-[#D9531E]">Kembali ke login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div><Label>Email</Label><Input data-testid="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 h-11" /></div>
          {error && <div className="text-sm text-[#DC2626] bg-[#DC2626]/10 rounded-lg px-3 py-2">{error}</div>}
          <Button data-testid="forgot-submit" disabled={loading} className="w-full h-11 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] font-bold">
            {loading ? <Loader2 className="animate-spin" size={18} /> : "Kirim Tautan Reset"}
          </Button>
          <p className="text-sm text-center text-[#7A6E65]"><Link to="/login" className="font-semibold text-[#D9531E]">Kembali ke login</Link></p>
        </form>
      )}
    </AuthShell>
  );
}
