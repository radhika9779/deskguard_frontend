import { useState, useEffect, useCallback } from "react";
import { Trash2, ChevronDown } from "lucide-react";
import { getAbandoned, freeDesk as apiFreeDesk, Desk } from "../../api";

interface AbandonedDeskRow {
  id: string;       // desk mongo _id
  desk: string;      // deskId
  student: string;
  rollNo: string;
  checkIn: string;
  timeAbandoned: string;
  reason: "Away timeout" | "Session timeout" | "Other";
  zone: string;
}

function mapRow(d: Desk): AbandonedDeskRow {
  const cs = d.currentSession && typeof d.currentSession === "object" ? d.currentSession : null;
  const studentName = cs?.student && typeof cs.student === "object" ? (cs.student as any).name : "Unknown";
  const rollNo = cs?.student && typeof cs.student === "object" ? (cs.student as any).rollNo : "—";
  const checkinDate = cs?.checkinTime ? new Date(cs.checkinTime) : null;
  const abandonedDate = (cs as any)?.checkoutTime ? new Date((cs as any).checkoutTime) : null;
  const endReason = (cs as any)?.endReason;

  let reason: AbandonedDeskRow["reason"] = "Other";
  if (endReason === "away_timeout") reason = "Away timeout";
  else if (endReason === "session_timeout") reason = "Session timeout";

  return {
    id: d._id,
    desk: d.deskId,
    student: studentName,
    rollNo,
    checkIn: checkinDate ? checkinDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—",
    timeAbandoned: abandonedDate ? abandonedDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—",
    reason,
    zone: `${d.wing} Wing`,
  };
}

export function AbandonedDesks() {
  const [rows, setRows] = useState<AbandonedDeskRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filterReason, setFilterReason] = useState("All");
  const [filterZone, setFilterZone] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [freeingId, setFreeingId] = useState<string | null>(null);
  const [bulkFreeing, setBulkFreeing] = useState(false);

  const fetchAbandoned = useCallback(async () => {
    try {
      const res = await getAbandoned();
      setRows((res.data as Desk[]).map(mapRow));
      setError("");
    } catch {
      setError("Could not load abandoned desks. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAbandoned();
    const interval = setInterval(fetchAbandoned, 20000);
    return () => clearInterval(interval);
  }, [fetchAbandoned]);

  const toggleRow = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(prev => prev.size === rows.length ? new Set() : new Set(rows.map(r => r.id)));
  };

  const freeSelected = async () => {
    setBulkFreeing(true);
    try {
      const targets = rows.filter(r => selected.has(r.id));
      await Promise.all(targets.map(r => apiFreeDesk(r.desk, "Bulk freed by librarian")));
      setSelected(new Set());
      await fetchAbandoned();
    } catch {
      setError("Could not free some desks");
    } finally {
      setBulkFreeing(false);
    }
  };

  const freeRow = async (row: AbandonedDeskRow) => {
    setFreeingId(row.id);
    try {
      await apiFreeDesk(row.desk, "Freed manually by librarian");
      setSelected(prev => { const n = new Set(prev); n.delete(row.id); return n; });
      await fetchAbandoned();
    } catch {
      setError("Could not free desk");
    } finally {
      setFreeingId(null);
    }
  };

  const zones = ["All", ...Array.from(new Set(rows.map(d => d.zone)))];
  const reasons = ["All", "Away timeout", "Session timeout"];

  const filtered = rows.filter(r =>
    (filterReason === "All" || r.reason === filterReason) &&
    (filterZone === "All" || r.zone === filterZone)
  );

  return (
    <div className="flex-1 overflow-auto p-6" style={{ background: "var(--background)" }}>
      <div className="mb-6">
        <h1 style={{ color: "var(--foreground)" }}>Abandoned Desks</h1>
        <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>
          {rows.length} desk{rows.length !== 1 ? "s" : ""} currently flagged as abandoned
        </p>
      </div>

      {error && (
        <div className="rounded p-3 mb-4" style={{ background: "#A32D2D10", border: "1px solid #A32D2D30" }}>
          <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4">
        <SelectFilter label="Reason" value={filterReason} options={reasons} onChange={setFilterReason} />
        <SelectFilter label="Zone" value={filterZone} options={zones} onChange={setFilterZone} />
        {selected.size > 0 && (
          <button
            onClick={freeSelected}
            disabled={bulkFreeing}
            className="ml-auto flex items-center gap-2 px-4 py-2 rounded transition-opacity hover:opacity-90"
            style={{ background: "var(--destructive)", color: "var(--destructive-foreground)", fontSize: "13px", fontWeight: 500, opacity: bulkFreeing ? 0.7 : 1 }}
          >
            <Trash2 size={14} />
            {bulkFreeing ? "Freeing..." : `Free ${selected.size} selected desk${selected.size > 1 ? "s" : ""}`}
          </button>
        )}
      </div>

      {loading ? (
        <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center", padding: "60px 0" }}>Loading...</p>
      ) : (
        <div className="rounded overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <table className="w-full" style={{ borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#D3D1C7" }}>
                <th className="px-4 py-3 text-left" style={{ width: "36px" }}>
                  <input
                    type="checkbox"
                    checked={selected.size === filtered.length && filtered.length > 0}
                    onChange={toggleAll}
                    className="rounded"
                  />
                </th>
                {["Desk ID", "Student Name", "Roll No.", "Check-in", "Zone", "Action"].map(h => (
                  <th key={h} className="px-4 py-3 text-left" style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "#3A3A3A" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, i) => (
                <tr
                  key={row.id}
                  style={{
                    background: selected.has(row.id) ? "var(--secondary)" : i % 2 === 0 ? "var(--card)" : "#FAFAF7",
                    borderBottom: "1px solid var(--border)",
                    transition: "background 0.1s",
                  }}
                  onMouseEnter={(e) => { if (!selected.has(row.id)) (e.currentTarget as HTMLTableRowElement).style.background = "#E6F1FB"; }}
                  onMouseLeave={(e) => { if (!selected.has(row.id)) (e.currentTarget as HTMLTableRowElement).style.background = i % 2 === 0 ? "var(--card)" : "#FAFAF7"; }}
                >
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selected.has(row.id)} onChange={() => toggleRow(row.id)} className="rounded" />
                  </td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--primary)" }}>{row.desk}</td>
                  <td className="px-4 py-3" style={{ fontWeight: 500 }}>{row.student}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", color: "var(--muted-foreground)", fontSize: "12px" }}>{row.rollNo}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>{row.checkIn}</td>
                  <td className="px-4 py-3" style={{ fontSize: "12px" }}>{row.zone}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => freeRow(row)}
                      disabled={freeingId === row.id}
                      className="px-3 py-1.5 rounded transition-opacity hover:opacity-80"
                      style={{ background: "var(--destructive)", color: "var(--destructive-foreground)", fontSize: "12px", fontWeight: 500, opacity: freeingId === row.id ? 0.7 : 1 }}
                    >
                      {freeingId === row.id ? "Freeing..." : "Free Desk"}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                    No abandoned desks matching current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SelectFilter({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="appearance-none rounded pl-3 pr-8 py-1.5 cursor-pointer"
        style={{
          background: "var(--card)",
          border: "1px solid var(--border)",
          fontSize: "13px",
          color: "var(--foreground)",
        }}
      >
        {options.map(o => <option key={o} value={o}>{label}: {o}</option>)}
      </select>
      <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--muted-foreground)" }} />
    </div>
  );
}
