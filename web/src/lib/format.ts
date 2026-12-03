const dateTimeFormat = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });

/// Tanggal dan jam gaya Indonesia, mis. "2 Des 2026, 18.12". Kosong bila waktu tidak diketahui.
export const formatDateTime = (iso: string | null) => (iso ? dateTimeFormat.format(new Date(iso)) : "");
