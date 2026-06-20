import { useState, useEffect } from "react";
import { Search, X, ChevronRight } from "lucide-react";
import { getStudents, getStudentHistory } from "../../api";

interface Student {
  _id: string;
  name: string;
  rollNo: string;
  currentDesk?: string | null;
  sessionsToday: number;
  violations: number;
  streak: number;
  totalSessions: number;
}

interface HistoryRow { date: string; desk: string; duration: string; reason: string }

const reasonColor: Record<string, string> = {
  "Active": "#185FA5",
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

function mapReason(s: any): string {
  if (s.status === "active" || s.status === "away") return "Active";
  if (s.endReason === "manual") return "Manual checkout";
  if (s.endReason === "session_timeout") return "Session timeout";
  return "Abandoned";
}

export function Students() {
  const [query, setQuery] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<Student | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    getStudents()
      .then(res => setStudents(res.data as Student[]))
      .catch(() => setError("Could not load students. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  const openDetail = async (s: Student) => {
    setDetail(s);
    setHistoryLoading(true);
    try {
      const res = await getStudentHistory(s._id);
      const rows: HistoryRow[] = (res.data as any[]).map(sess => {
        const checkin = new Date(sess.checkinTime);
        const checkout = sess.checkoutTime ? new Date(sess.checkoutTime) : null;
        return {
          date: checkin.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }),
          desk: sess.deskId,
          duration: checkout ? fmtDuration(checkout.getTime() - checkin.getTime()) : "In progress",
          reason: mapReason(sess),
        };
      });
      setHistory(rows);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase()) ||
    s.rollNo.toLowerCase().includes(query.toLowerCase())
  );

  if (detail) {
    return (
      <div className="flex-1 overflow-auto p-6" style={{ background: "var(--background)" }}>
        <button
          onClick={() => setDetail(null)}
          className="flex items-center gap-1.5 mb-6 transition-opacity hover:opacity-70"
          style={{ fontSize: "13px", color: "var(--primary)" }}
        >
          ← Back to Students
        </button>
        <div className="flex items-start gap-5 mb-6">
          <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--primary)", color: "white", fontSize: "18px", fontWeight: 600 }}>
            {detail.name[0]}
          </div>
          <div>
            <h1 style={{ color: "var(--foreground)" }}>{detail.name}</h1>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--muted-foreground)" }}>{detail.rollNo}</p>
            <div className="flex items-center gap-3 mt-2">
              {detail.currentDesk && (
                <span className="px-2 py-0.5 rounded-full" style={{ background: "#185FA520", color: "#185FA5", fontSize: "11px", fontWeight: 500 }}>
                  Currently at {detail.currentDesk}
                </span>
              )}
              {detail.violations > 0 && (
                <span className="px-2 py-0.5 rounded-full" style={{ background: "#A32D2D20", color: "#A32D2D", fontSize: "11px", fontWeight: 500 }}>
                  {detail.violations} violation{detail.violations > 1 ? "s" : ""}
                </span>
              )}
              {detail.streak > 0 && (
                <span className="px-2 py-0.5 rounded-full" style={{ background: "#D4860B20", color: "#D4860B", fontSize: "11px", fontWeight: 500 }}>
                  🔥 {detail.streak}-day streak
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: "Sessions Today", value: detail.sessionsToday },
            { label: "Total Violations", value: detail.violations },
            { label: "Total Sessions", value: detail.totalSessions },
          ].map(s => (
            <div key={s.label} className="rounded p-4" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
              <p style={{ fontSize: "11px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</p>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: "24px", fontWeight: 600, color: "var(--foreground)", marginTop: "4px" }}>{s.value}</p>
            </div>
          ))}
        </div>

        <h2 className="mb-3" style={{ fontSize: "13px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted-foreground)" }}>Session History</h2>
        {historyLoading ? (
          <p style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>Loading...</p>
        ) : (
          <div className="rounded overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
            <table className="w-full" style={{ borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ background: "#D3D1C7" }}>
                  {["Date", "Desk", "Duration", "Outcome"].map(h => (
                    <th key={h} className="px-4 py-3 text-left" style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "#3A3A3A" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.map((row, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? "var(--card)" : "#FAFAF7", borderBottom: "1px solid var(--border)" }}>
                    <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>{row.date}</td>
                    <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--primary)" }}>{row.desk}</td>
                    <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px" }}>{row.duration}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full" style={{ background: (reasonColor[row.reason] || "#888") + "18", color: reasonColor[row.reason] || "#888", fontSize: "11px", fontWeight: 500 }}>{row.reason}</span>
                    </td>
                  </tr>
                ))}
                {history.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                      No session history yet.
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

  return (
    <div className="flex-1 overflow-auto p-6" style={{ background: "var(--background)" }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ color: "var(--foreground)" }}>Students</h1>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{students.length} registered students</p>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--muted-foreground)" }} />
          <input
            type="text"
            placeholder="Search by name or roll number…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="pl-9 pr-8 py-2 rounded"
            style={{ background: "var(--card)", border: "1px solid var(--border)", fontSize: "13px", width: "280px", color: "var(--foreground)", outline: "none" }}
          />
          {query && (
            <button onClick={() => setQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2" style={{ color: "var(--muted-foreground)" }}>
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded p-3 mb-4" style={{ background: "#A32D2D10", border: "1px solid #A32D2D30" }}>
          <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>
        </div>
      )}

      {loading ? (
        <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center", padding: "60px 0" }}>Loading students...</p>
      ) : (
        <div className="rounded overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <table className="w-full" style={{ borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#D3D1C7" }}>
                {["Name", "Roll No.", "Current Desk", "Sessions Today", "Violations", ""].map(h => (
                  <th key={h} className="px-4 py-3 text-left" style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "#3A3A3A" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, i) => (
                <tr
                  key={s.rollNo}
                  onClick={() => openDetail(s)}
                  className="cursor-pointer"
                  style={{ background: i % 2 === 0 ? "var(--card)" : "#FAFAF7", borderBottom: "1px solid var(--border)" }}
                  onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = "#E6F1FB"}
                  onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = i % 2 === 0 ? "var(--card)" : "#FAFAF7"}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--primary)", color: "white", fontSize: "11px", fontWeight: 600 }}>
                        {s.name[0]}
                      </div>
                      <span style={{ fontWeight: 500 }}>{s.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--muted-foreground)" }}>{s.rollNo}</td>
                  <td className="px-4 py-3">
                    {s.currentDesk
                      ? <span style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--primary)" }}>{s.currentDesk}</span>
                      : <span style={{ color: "var(--muted-foreground)", fontSize: "12px" }}>—</span>
                    }
                  </td>
                  <td className="px-4 py-3" style={{ fontFamily: "var(--font-mono)" }}>{s.sessionsToday}</td>
                  <td className="px-4 py-3">
                    {s.violations > 0
                      ? <span className="px-2 py-0.5 rounded-full" style={{ background: "#A32D2D20", color: "#A32D2D", fontSize: "11px", fontWeight: 500 }}>{s.violations}</span>
                      : <span style={{ color: "var(--muted-foreground)", fontSize: "12px" }}>—</span>
                    }
                  </td>
                  <td className="px-4 py-3 text-right">
                    <ChevronRight size={14} style={{ color: "var(--muted-foreground)" }} />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                    No students found matching "{query}".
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
