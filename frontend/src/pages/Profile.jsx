import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiErrorDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { LogOut, User, Save } from "lucide-react";

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [whatsapp, setWhatsapp] = useState(user?.whatsapp || "");
  const [address, setAddress] = useState(user?.address || "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await updateProfile({ name, whatsapp, address });
      toast.success("Profil diperbarui");
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    } finally { setSaving(false); }
  };

  return (
    <div className="fade-up max-w-xl mx-auto">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#251C17] mb-5">Profil Saya</h1>
      <div className="bg-white border border-[#E6DBCF] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="h-14 w-14 rounded-2xl bg-[#D9531E] text-white flex items-center justify-center"><User size={26} /></div>
          <div><div className="font-bold text-lg text-[#251C17]">{user?.name}</div><div className="text-sm text-[#7A6E65]">{user?.email}</div></div>
        </div>
        <div className="space-y-4">
          <div><Label>Nama</Label><Input data-testid="profile-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1" /></div>
          <div><Label>Email</Label><Input value={user?.email} disabled className="mt-1 bg-[#F4EDE4]" /></div>
          <div><Label>Nomor WhatsApp</Label><Input data-testid="profile-whatsapp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="628xxxx" className="mt-1" /></div>
          <div><Label>Alamat</Label><Textarea data-testid="profile-address" value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1" /></div>
        </div>
        <Button data-testid="profile-save" onClick={save} disabled={saving} className="mt-5 w-full h-11 rounded-xl bg-[#D9531E] hover:bg-[#B83F12] gap-2"><Save size={17} /> Simpan Perubahan</Button>
        <Button data-testid="profile-logout" onClick={async () => { await logout(); navigate("/login"); }} variant="outline" className="mt-3 w-full h-11 rounded-xl border-[#E6DBCF] text-[#DC2626] hover:bg-[#DC2626]/5 gap-2"><LogOut size={17} /> Keluar</Button>
      </div>
    </div>
  );
}
