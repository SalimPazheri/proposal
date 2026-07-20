import { useState, useEffect } from "react";
import { fetchStockLedger, type LedgerEntry } from "../lib/stockLedger";

// ─── Stock Ledger Panel ─────────────────────────────────────────────────────
// Shows a running Date / Ref / Qty-IN / Qty-OUT / Balance / Remarks table for
// a given customer + commodity, built from actual GRN (IN) and GDN (OUT)
// line items. Nothing is stored separately — it's always derived live from
// storage_grn_items / storage_gdn_items, so it stays correct automatically
// when GRNs/GDNs are created, edited, or deleted. Fetch logic lives in
// src/lib/stockLedger.ts so the print functions can reuse it too.

export default function StockLedgerPanel({ customerId, commodity }: { customerId: string; commodity: string }) {
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = commodity.trim();
    if (!customerId || !trimmed) {
      setEntries([]);
      return;
    }
    let cancelled = false;
    setLoading(true);

    fetchStockLedger(customerId, trimmed).then(withBalance => {
      if (cancelled) return;
      setEntries(withBalance);
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [customerId, commodity]);

  const trimmed = commodity.trim();
  if (!customerId || !trimmed) return null;

  if (loading) {
    return <div className="text-xs text-gray-400 py-2 px-1">Loading stock history for "{trimmed}"…</div>;
  }

  if (entries.length === 0) {
    return (
      <div className="mt-2 mb-1 px-3 py-2 bg-gray-50 border border-dashed border-gray-200 rounded-lg text-xs text-gray-400 italic">
        No prior stock movement for "{trimmed}" — this will be the first entry.
      </div>
    );
  }

  const currentBalance = entries[entries.length - 1].balance;

  return (
    <div className="mt-2 mb-1 border border-gray-200 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50 border-b border-gray-200">
        <span className="text-xs font-semibold text-gray-600">Stock Ledger — {trimmed}</span>
        <span className="text-xs font-medium text-gray-500">
          Current Balance:{" "}
          <span className={`font-semibold ${currentBalance < 0 ? "text-red-600" : "text-indigo-600"}`}>
            {currentBalance.toLocaleString()}
          </span>
        </span>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", minWidth: "560px" }}>
          <thead>
            <tr style={{ background: "#f9fafb" }}>
              {["Date", "Ref", "Qty-IN", "Qty-OUT", "Balance", "Remarks"].map((h, i) => (
                <th
                  key={i}
                  style={{
                    padding: "5px 8px",
                    textAlign: i >= 2 && i <= 4 ? "right" : "left",
                    fontWeight: 600,
                    color: "#6b7280",
                    borderBottom: "1px solid #e5e7eb",
                    whiteSpace: "nowrap",
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={i} style={{ borderTop: "1px solid #f3f4f6", background: i % 2 === 0 ? "#fff" : "#fafafa" }}>
                <td style={{ padding: "4px 8px", color: "#374151", whiteSpace: "nowrap" }}>
                  {e.date ? new Date(e.date).toLocaleDateString("en-GB") : "—"}
                </td>
                <td style={{ padding: "4px 8px", fontFamily: "monospace", color: "#4338ca" }}>{e.ref}</td>
                <td style={{ padding: "4px 8px", textAlign: "right", color: e.qtyIn > 0 ? "#16a34a" : "#d1d5db" }}>
                  {e.qtyIn > 0 ? e.qtyIn.toLocaleString() : "—"}
                </td>
                <td style={{ padding: "4px 8px", textAlign: "right", color: e.qtyOut > 0 ? "#dc2626" : "#d1d5db" }}>
                  {e.qtyOut > 0 ? e.qtyOut.toLocaleString() : "—"}
                </td>
                <td style={{ padding: "4px 8px", textAlign: "right", fontWeight: 600, color: "#374151" }}>
                  {e.balance.toLocaleString()}
                </td>
                <td style={{ padding: "4px 8px", color: "#6b7280" }}>{e.remarks || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
