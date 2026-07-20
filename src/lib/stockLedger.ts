import { supabase } from "./supabase";

// ─── Shared stock ledger logic ─────────────────────────────────────────────
// Used by both the on-screen StockLedgerPanel (React) and the print
// functions in GRNTab/GDNTab (plain async calls, no React involved).
// Always derived live from storage_grn_items (IN) / storage_gdn_items (OUT)
// — no separate ledger table to keep in sync.

export interface LedgerEntry {
  date: string;
  ref: string;
  qtyIn: number;
  qtyOut: number;
  remarks: string;
  balance: number;
}

export async function fetchStockLedger(customerId: string, commodity: string): Promise<LedgerEntry[]> {
  const trimmed = commodity.trim();
  if (!customerId || !trimmed) return [];

  const [{ data: grnItems }, { data: gdnItems }] = await Promise.all([
    supabase
      .from("storage_grn_items")
      .select("no_of_packages, commodity, storage_grn!inner(grn_number, received_date, customer_id, remarks)")
      .eq("storage_grn.customer_id", customerId)
      .ilike("commodity", trimmed),
    supabase
      .from("storage_gdn_items")
      .select("no_of_packages, commodity, remarks, storage_gdn!inner(gdn_number, delivery_date, customer_id)")
      .eq("storage_gdn.customer_id", customerId)
      .ilike("commodity", trimmed),
  ]);

  const inRows = (grnItems || []).map((r: any) => ({
    date: r.storage_grn?.received_date || "",
    ref: r.storage_grn?.grn_number || "—",
    qtyIn: Number(r.no_of_packages) || 0,
    qtyOut: 0,
    remarks: r.storage_grn?.remarks || "",
  }));

  const outRows = (gdnItems || []).map((r: any) => ({
    date: r.storage_gdn?.delivery_date || "",
    ref: r.storage_gdn?.gdn_number || "—",
    qtyIn: 0,
    qtyOut: Number(r.no_of_packages) || 0,
    remarks: r.remarks || "",
  }));

  const merged = [...inRows, ...outRows].sort(
    (a, b) => a.date.localeCompare(b.date) || a.ref.localeCompare(b.ref)
  );

  let running = 0;
  return merged.map(e => {
    running += e.qtyIn - e.qtyOut;
    return { ...e, balance: running };
  });
}

// Fetch ledgers for several commodities at once (used when printing a
// document that has multiple distinct commodities on it).
export async function fetchStockLedgers(customerId: string, commodities: string[]): Promise<Record<string, LedgerEntry[]>> {
  const unique = Array.from(new Set(commodities.map(c => c.trim()).filter(Boolean)));
  const results = await Promise.all(unique.map(c => fetchStockLedger(customerId, c)));
  const map: Record<string, LedgerEntry[]> = {};
  unique.forEach((c, i) => { map[c] = results[i]; });
  return map;
}
