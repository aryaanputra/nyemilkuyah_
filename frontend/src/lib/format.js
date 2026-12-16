export const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

export const STATUS_FLOW = [
  "menunggu_pembayaran",
  "pembayaran_berhasil",
  "diproses",
  "siap",
  "selesai",
];

export const STATUS_LABEL = {
  menunggu_pembayaran: "Menunggu Pembayaran",
  pembayaran_berhasil: "Pembayaran Berhasil",
  diproses: "Diproses",
  siap: "Siap Diambil/Dikirim",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const STATUS_COLOR = {
  menunggu_pembayaran: "bg-[#EAA122]/15 text-[#8a5a08]",
  pembayaran_berhasil: "bg-[#2D6A4F]/15 text-[#2D6A4F]",
  diproses: "bg-[#2563EB]/15 text-[#2563EB]",
  siap: "bg-[#7c3aed]/15 text-[#7c3aed]",
  selesai: "bg-[#059669]/15 text-[#059669]",
  dibatalkan: "bg-[#DC2626]/15 text-[#DC2626]",
};

export const PAY_LABEL = { qris: "QRIS", cod: "COD (Bayar di Tempat)" };
export const PAYSTATUS_LABEL = { pending: "Belum Dibayar", paid: "Sudah Dibayar", failed: "Gagal" };

export function formatDate(iso) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  } catch { return iso; }
}
