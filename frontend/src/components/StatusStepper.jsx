import React from "react";
import { STATUS_FLOW, STATUS_LABEL } from "@/lib/format";
import { Check, Clock } from "lucide-react";

export default function StatusStepper({ status }) {
  if (status === "dibatalkan") {
    return (
      <div data-testid="order-status-stepper" className="rounded-xl bg-[#DC2626]/10 text-[#DC2626] font-semibold p-4 text-center">
        Pesanan Dibatalkan
      </div>
    );
  }
  const currentIdx = STATUS_FLOW.indexOf(status);

  return (
    <div data-testid="order-status-stepper" className="flex flex-col gap-0">
      {STATUS_FLOW.map((s, i) => {
        const done = i < currentIdx;
        const active = i === currentIdx;
        const last = i === STATUS_FLOW.length - 1;
        return (
          <div key={s} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-colors
                ${done ? "bg-[#059669] text-white" : active ? "bg-[#D9531E] text-white ring-4 ring-[#D9531E]/20" : "bg-[#E6DBCF] text-[#7A6E65]"}`}>
                {done ? <Check size={16} /> : active ? <Clock size={16} /> : i + 1}
              </div>
              {!last && <div className={`w-0.5 flex-1 min-h-[28px] ${done ? "bg-[#059669]" : "bg-[#E6DBCF]"}`} />}
            </div>
            <div className={`pb-6 pt-1 ${active ? "font-bold text-[#251C17]" : done ? "text-[#059669] font-medium" : "text-[#7A6E65]"}`}>
              {STATUS_LABEL[s]}
              {active && <div className="text-xs font-normal text-[#7A6E65]">Sedang berlangsung</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
