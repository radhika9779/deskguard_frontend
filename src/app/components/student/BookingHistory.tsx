import { useState, useEffect } from "react";
import { Clock, MapPin, CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import { getMyHistory, SessionData } from "../../../api";

type UiReason = "active" | "manual" | "timeout" | "abandoned";

interface UiSession {
  id: string;
  date: string;
  desk: string;
  checkIn: string;
  checkOut: string;
  duration: string;
  reason: UiReason;
  zone: string;
}

const reasonConfig: Record<UiReason, { label: string; color: string; icon: React.ReactNode }> = {
  active:    { label: "Active",        color: "#185FA5", icon: <Clock size={12} /> },
  manual:    { label: "Checked out",   color: "#0F6E56", icon: <CheckCircle size={12} /> },
  timeout:   { label: "Session ended", color: "#D4860B", icon: <AlertTriangle size={12} /> },
  abandoned: { label: "Abandoned",     color: "#A32D2D", icon: <XCircle size={12} /> },
};

function mapEndReason(s: SessionData): UiReason {
  if (s.status === "active" || s.status === "away") return "active";
  if (s.endReason === "manual") return "manual";
  if (s.endReason === "session_timeout") return "timeout";
  return "abandoned"; // away_timeout, librarian, or unknown
}

function fmtDuration(mins: number) {
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function BookingHistory() {
  const [filter, setFilter] = useState<"all" | UiReason>("all");
  const [sessions, setSessions] = useState<UiSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyHistory()
      .then(res => {
        const rows: UiSession[] = (res.data as SessionData[]).map(s => {
          const checkin = new Date(s.checkinTime);
          const checkout = s.checkoutTime ? new Date(s.checkoutTime) : null;
          const durationMin = checkout ? (checkout.getTime() - checkin.getTime()) / 60000 : 0;
          const deskId = typeof s.desk === "object" ? (s.desk as any).deskId : s.deskId;
          const wing = typeof s.desk === "object" ? (s.desk as any).wing : deskId?.[0];
          return {
            id: s._id.slice(-6).toUpperCase(),
            date: checkin.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }),
            desk: deskId,
            checkIn: checkin.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            checkOut: checkout ? checkout.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "In progress",
            duration: checkout ? fmtDuration(durationMin) : "—",
            reason: mapEndReason(s),
            zone: `${wing} Wing`,
          };
        });
        setSessions(rows);
      })
      .catch(() => setError("Could not load history. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  const stats = {
    total: sessions.length,
    completed: sessions.filter(s => s.reason === "manual").length,
    violations: sessions.filter(s => s.reason === "abandoned").length,
    totalHours: (() => {
      const totalMin = sessions.reduce((sum, s) => {
        const m = s.duration.match(/(?:(\d+)h\s*)?(?:(\d+)m)?/);
        if (!m) return sum;
        return sum + (parseInt(m[1] || "0") * 60) + parseInt(m[2] || "0");
      }, 0);
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      return `${h}h ${m}m`;
    })(),
  };

  const filters: ("all" | UiReason)[] = ["all", "active", "manual", "timeout", "abandoned"];
  const filtered = sessions.filter(s => filter === "all" || s.reason === filter);

  return (
    <div className="flex flex-col gap-5 p-5">
      <div className="pt-2">
        <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>Booking History</h1>
        <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>Your past library sessions</p>
      </div>

      {error && (
        <div className="rounded-lg p-3" style={{ background: "#A32D2D10", border: "1px solid #A32D2D30" }}>
          <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>
        </div>
      )}

      {loading ? (
        <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center", padding: "40px 0" }}>Loading history...</p>
      ) : (
        <>
          {/* Summary stats */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Total Sessions", value: stats.total, color: "var(--foreground)" },
              { label: "Hours Logged", value: stats.totalHours, color: "#185FA5" },
              { label: "Completed", value: stats.completed, color: "#0F6E56" },
              { label: "Violations", value: stats.violations, color: "#A32D2D" },
            ].map(s => (
              <div key={s.label} className="rounded-xl p-3.5" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
                <p style={{ fontSize: "10px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.label}</p>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "20px", fontWeight: 700, color: s.color, marginTop: "3px", lineHeight: 1 }}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Filter chips */}
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {filters.map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className="shrink-0 px-3 py-1.5 rounded-full capitalize transition-colors"
                style={{
                  background: filter === f ? "var(--primary)" : "var(--card)",
                  color: filter === f ? "white" : "var(--muted-foreground)",
                  border: `1px solid ${filter === f ? "var(--primary)" : "var(--border)"}`,
                  fontSize: "12px",
                }}>
                {f === "all" ? "All" : reasonConfig[f]?.label ?? f}
              </button>
            ))}
          </div>

          {/* Session list */}
          <div className="flex flex-col gap-3 pb-4">
            {filtered.map(s => {
              const rc = reasonConfig[s.reason];
              return (
                <div key={s.id} className="rounded-xl overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
                  <div className="flex items-center justify-between px-4 py-3" style={{ background: "var(--muted)", borderBottom: "1px solid var(--border)" }}>
                    <div className="flex items-center gap-2">
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--muted-foreground)" }}>{s.id}</span>
                      <span className="w-1 h-1 rounded-full" style={{ background: "var(--muted-foreground)" }} />
                      <span style={{ fontSize: "12px", color: "var(--foreground)" }}>{s.date}</span>
                    </div>
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full"
                      style={{ background: rc.color + "18", color: rc.color, fontSize: "10px", fontWeight: 600 }}>
                      {rc.icon} {rc.label}
                    </span>
                  </div>
                  <div className="px-4 py-3">
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin size={13} style={{ color: "var(--primary)" }} />
                      <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, fontSize: "14px", color: "var(--primary)" }}>{s.desk}</span>
                      <span style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>· {s.zone}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {[
                        { label: "Check-in", value: s.checkIn },
                        { label: "Check-out", value: s.checkOut },
                        { label: "Duration", value: s.duration },
                      ].map(item => (
                        <div key={item.label}>
                          <p style={{ fontSize: "9px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{item.label}</p>
                          <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 500, marginTop: "2px" }}>{item.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="py-12 text-center">
                <p style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>No sessions matching this filter.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
