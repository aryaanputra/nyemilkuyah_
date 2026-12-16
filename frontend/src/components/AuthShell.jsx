import React from "react";
import { Cookie } from "lucide-react";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF6F0]">
      <div className="hidden lg:block relative overflow-hidden">
        <img src="https://images.unsplash.com/photo-1528751014936-863e6e7a319c?crop=entropy&cs=srgb&fm=jpg&q=85&w=1000" alt="cemilan" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-[#251C17]/60" />
        <div className="relative h-full flex flex-col justify-end p-12 text-white">
          <span className="h-12 w-12 rounded-2xl bg-[#D9531E] flex items-center justify-center mb-4"><Cookie size={26} /></span>
          <h2 className="text-4xl font-extrabold tracking-tight">Cemilan<span className="text-[#EAA122]">Ku</span></h2>
          <p className="mt-2 text-white/80 max-w-sm">Toko cemilan online terlengkap. Pesan keripik, kerupuk & camilan pedas favorit dengan mudah.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md fade-up">
          <div className="lg:hidden flex items-center gap-2 mb-6">
            <span className="h-10 w-10 rounded-xl bg-[#D9531E] flex items-center justify-center text-white"><Cookie size={22} /></span>
            <span className="font-extrabold text-xl text-[#251C17]">Cemilan<span className="text-[#D9531E]">Ku</span></span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#251C17]">{title}</h1>
          {subtitle && <p className="text-[#7A6E65] mt-1 mb-6">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
