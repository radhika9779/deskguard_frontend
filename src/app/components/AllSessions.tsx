import { useState, useEffect, useCallback } from "react";
import { Download } from "lucide-react";
import { getLiveSessions, getHistory } from "../../api";

type Tab = "live" | "history";

interface LiveRow {
  desk: string; student: string; rollNo: string; status: string;
  checkIn: string; duration: string; awayUsed: string;
}
interface HistoryRow {
  desk: string; student: string; rollNo: string;
  checkIn: string; checkOut: string; duration: string; reason: string;
}

const statusColor: Record<string, string> = {
  Occupied: "#185FA5",
  Away: "#D4860B",
};

const reasonColor: Record<string, string> = {
  "Manual checkout": "#0F6E56",
  "Session timeout": "#D4860B",
  "Abandoned": "#A32D2D",
};

function fmtDuration(ms: number) {
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function mapEndReason(s: any): string {
  if (s.endReason === "manual") return "Manual checkout";
  if (s.endReason === "session_timeout") return "Session timeout";
  return "Abandoned"; // away_timeout, librarian, or unknown
}

export function AllSessions() {
  const [tab, setTab] = useState<Tab>("live");
  const [liveSessions, setLiveSessions] = useState<LiveRow[]>([]);
  const [historyRows, setHistoryRows] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = useCallback(async () => {
    try {
      const [liveRes, histRes] = await Promise.all([getLiveSessions(), getHistory()]);

      const live: LiveRow[] = (liveRes.data as any[]).map(s => {
        const checkin = new Date(s.checkinTime);
        const awayUsedSec = s.awayUsedSeconds + (s.status === "away" && s.awayStart ? (Date.now() - new Date(s.awayStart).getTime()) / 1000 : 0);
        return {
          desk: s.deskId,
          student: s.student?.name || "Unknown",
          rollNo: s.student?.rollNo || "—",
          status: s.status === "away" ? "Away" : "Occupied",
          checkIn: checkin.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          duration: fmtDuration(Date.now() - checkin.getTime()),
          awayUsed: `${Math.floor(awayUsedSec / 60)} min`,
        };
      });

      const hist: HistoryRow[] = (histRes.data as any[]).map(s => {
        const checkin = new Date(s.checkinTime);
        const checkout = s.checkoutTime ? new Date(s.checkoutTime) : null;
        return {
          desk: s.deskId,
          student: s.student?.name || "Unknown",
          rollNo: s.student?.rollNo || "—",
          checkIn: checkin.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          checkOut: checkout ? checkout.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—",
          duration: checkout ? fmtDuration(checkout.getTime() - checkin.getTime()) : "—",
          reason: mapEndReason(s),
        };
      });

      setLiveSessions(live);
      setHistoryRows(hist);
      setError("");
    } catch {
      setError("Could not load sessions. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 20000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const exportCSV = () => {
    const headers = tab === "live"
      ? ["Desk", "Student", "Roll No.", "Status", "Check-in", "Duration", "Away Used"]
      : ["Desk", "Student", "Roll No.", "Check-in", "Check-out", "Duration", "Reason"];
    const rows = tab === "live"
      ? liveSessions.map(r => [r.desk, r.student, r.rollNo, r.status, r.checkIn, r.duration, r.awayUsed])
      : historyRows.map(r => [r.desk, r.student, r.rollNo, r.checkIn, r.checkOut, r.duration, r.reason]);
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `deskguard-${tab}-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-auto p-6" style={{ background: "var(--background)" }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ color: "var(--foreground)" }}>All Sessions</h1>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>Monitor live activity and review session history</p>
        </div>
        <button
          onClick={exportCSV}
          className="flex items-center gap-2 px-4 py-2 rounded transition-opacity hover:opacity-80"
          style={{ background: "var(--card)", border: "1px solid var(--border)", fontSize: "13px", fontWeight: 500 }}
        >
          <Download size={14} />
          Export CSV
        </button>
      </div>

      {error && (
        <div className="rounded p-3 mb-4" style={{ background: "#A32D2D10", border: "1px solid #A32D2D30" }}>
          <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-0 mb-4 rounded overflow-hidden" style={{ border: "1px solid var(--border)", display: "inline-flex", background: "var(--card)" }}>
        {([["live", "Live Sessions"], ["history", "Today's History"]] as [Tab, string][]).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className="px-5 py-2 transition-colors"
            style={{
              background: tab === id ? "var(--primary)" : "transparent",
              color: tab === id ? "var(--primary-foreground)" : "var(--muted-foreground)",
              fontSize: "13px",
              fontWeight: tab === id ? 500 : 400,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center", padding: "60px 0" }}>Loading...</p>
      ) : (
        <div className="rounded overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <table className="w-full" style={{ borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#D3D1C7" }}>
                {(tab === "live"
                  ? ["Desk", "Student", "Roll No.", "Status", "Check-in", "Duration", "Away Used"]
                  : ["Desk", "Student", "Roll No.", "Check-in", "Check-out", "Duration", "Left Reason"]
                ).map(h => (
                  <th key={h} className="px-4 py-3 text-left" style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "#3A3A3A" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tab === "live" ? liveSessions.map((row, i) => (
                <tr
                  key={row.desk + i}
                  style={{ background: i % 2 === 0 ? "var(--card)" : "#FAFAF7", borderBottom: "1px solid var(--border)" }}
                  onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "#E6F1FB"}
                  onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = i % 2 === 0 ? "var(--card)" : "#FAFAF7"}
                >
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--primary)" }}>{row.desk}</td>
                  <td className="px-4 py-3" style={{ fontWeight: 500 }}>{row.student}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", color: "var(--muted-foreground)", fontSize: "12px" }}>{row.rollNo}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full" style={{ background: (statusColor[row.status] || "#888") + "20", color: statusColor[row.status] || "#888", fontSize: "11px", fontWeight: 500 }}>{row.status}</span>
                  </td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>{row.checkIn}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>{row.duration}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--muted-foreground)" }}>{row.awayUsed}</td>
                </tr>
              )) : historyRows.map((row, i) => (
                <tr
                  key={row.desk + row.checkIn + i}
                  style={{ background: i % 2 === 0 ? "var(--card)" : "#FAFAF7", borderBottom: "1px solid var(--border)" }}
                  onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "#E6F1FB"}
                  onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = i % 2 === 0 ? "var(--card)" : "#FAFAF7"}
                >
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--primary)" }}>{row.desk}</td>
                  <td className="px-4 py-3" style={{ fontWeight: 500 }}>{row.student}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", color: "var(--muted-foreground)", fontSize: "12px" }}>{row.rollNo}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>{row.checkIn}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>{row.checkOut}</td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>{row.duration}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full" style={{ background: (reasonColor[row.reason] || "#888") + "18", color: reasonColor[row.reason] || "#888", fontSize: "11px", fontWeight: 500 }}>{row.reason}</span>
                  </td>
                </tr>
              ))}
              {((tab === "live" && liveSessions.length === 0) || (tab === "history" && historyRows.length === 0)) && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                    No sessions to show.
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
