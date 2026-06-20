import { useEffect, useState } from "react";
import { Clock, MapPin, Calendar, Bell, ChevronRight, CheckCircle, AlertTriangle, Coffee } from "lucide-react";
import { MySession } from "./StudentPortal";
import { getMyHistory } from "../../../api";

type StudentScreen = "dashboard" | "map" | "qr" | "session" | "away" | "history" | "profile" | "notifications";

interface Props {
  studentName: string;
  rollNo: string;
  session: MySession | null;
  loading: boolean;
  onNavigate: (s: StudentScreen) => void;
}

const AWAY_LIMIT_MIN = 20;
const SESSION_LIMIT_MIN = 120;

function fmtTime(date: Date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtDuration(mins: number) {
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function StudentDashboard({ studentName, rollNo, session, loading, onNavigate }: Props) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const firstName = studentName.split(" ")[0] || studentName;
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const currentStatus: "active" | "away" | "none" = !session ? "none" : session.status;

  const checkinDate = session ? new Date(session.checkinTime) : null;
  const elapsedMin = checkinDate ? (now.getTime() - checkinDate.getTime()) / 60000 : 0;
  const remainingMin = Math.max(0, SESSION_LIMIT_MIN - elapsedMin);
  const expiresDate = checkinDate ? new Date(checkinDate.getTime() + SESSION_LIMIT_MIN * 60000) : null;

  const awayUsedSec = session
    ? session.awayUsedSeconds + (session.status === "away" && session.awayStart ? (now.getTime() - new Date(session.awayStart).getTime()) / 1000 : 0)
    : 0;
  const awayUsedMin = Math.floor(awayUsedSec / 60);
  const awayRemainingMin = Math.max(0, AWAY_LIMIT_MIN - awayUsedMin);

  const statusConfig = {
    active: {
      label: "Session Active", color: "#185FA5", bg: "#E6F1FB", icon: <CheckCircle size={14} />,
      desc: session ? `Desk ${session.deskId} · ${fmtDuration(remainingMin)} remaining` : "",
    },
    away: {
      label: "Away Mode", color: "#D4860B", bg: "#FFF4E0", icon: <Coffee size={14} />,
      desc: `${awayUsedMin} min away · ${awayRemainingMin} min remaining`,
    },
    none: {
      label: "No Active Session", color: "#0F6E56", bg: "#E8F5F1", icon: <MapPin size={14} />,
      desc: "Find and book an available desk",
    },
  };
  const status = statusConfig[currentStatus];

  const notifications: { text: string; type: "warning" | "danger"; time: string }[] = [];
  if (session) {
    if (remainingMin < 30 && remainingMin > 0) {
      notifications.push({ text: `Session expiring in ${Math.round(remainingMin)} minutes`, type: "warning", time: "now" });
    }
    if (session.status === "away" && awayRemainingMin <= 5) {
      notifications.push({ text: `Away timer: ${awayRemainingMin} minutes remaining`, type: "danger", time: "now" });
    }
  }

  // Recent sessions from history
  const [recentSessions, setRecentSessions] = useState<{ date: string; desk: string; duration: string; status: string }[]>([]);
  useEffect(() => {
    getMyHistory()
      .then((res: any) => {
        const rows = (res.data || []).slice(0, 3).map((s: any) => ({
          date: new Date(s.checkinTime).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
          desk: s.deskId,
          duration: s.checkoutTime
            ? fmtDuration((new Date(s.checkoutTime).getTime() - new Date(s.checkinTime).getTime()) / 60000)
            : "In progress",
          status: s.status === "active" || s.status === "away" ? "active" : "done",
        }));
        setRecentSessions(rows);
      })
      .catch(() => setRecentSessions([]));
  }, []);

  return (
    <div className="flex flex-col gap-5 p-5">
      {/* Header */}
      <div className="flex items-start justify-between pt-2">
        <div>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", fontFamily: "var(--font-mono)", letterSpacing: "0.04em" }}>
            {greeting}
          </p>
          <h1 style={{ fontSize: "22px", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.2 }}>{firstName} 👋</h1>
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)", fontFamily: "var(--font-mono)", marginTop: "2px" }}>{rollNo}</p>
        </div>
        <button onClick={() => onNavigate("notifications")} className="relative p-2 rounded-full transition-colors"
          style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <Bell size={16} />
          {notifications.length > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full" style={{ background: "#A32D2D" }} />
          )}
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl p-4 text-center" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <p style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>Loading your session...</p>
        </div>
      ) : (
        <>
          {/* Status Card */}
          <div className="rounded-xl p-4" style={{ background: status.bg, border: `1.5px solid ${status.color}30` }}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span style={{ color: status.color }}>{status.icon}</span>
                <span style={{ fontSize: "12px", fontWeight: 600, color: status.color, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  {status.label}
                </span>
              </div>
              {currentStatus !== "none" && (
                <button onClick={() => onNavigate(currentStatus === "away" ? "away" : "session")}
                  className="flex items-center gap-1 transition-opacity hover:opacity-70"
                  style={{ fontSize: "11px", color: status.color, fontWeight: 500 }}>
                  View <ChevronRight size={12} />
                </button>
              )}
            </div>
            <p style={{ fontSize: "14px", color: "var(--foreground)", fontWeight: 500 }}>{status.desc}</p>

            {currentStatus === "active" && checkinDate && expiresDate && (
              <div className="mt-3 pt-3 border-t flex items-center gap-4" style={{ borderColor: `${status.color}20` }}>
                <div>
                  <p style={{ fontSize: "10px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Check-in</p>
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", fontWeight: 500 }}>{fmtTime(checkinDate)}</p>
                </div>
                <div>
                  <p style={{ fontSize: "10px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Expires</p>
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", fontWeight: 500 }}>{fmtTime(expiresDate)}</p>
                </div>
                <div>
                  <p style={{ fontSize: "10px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Away Used</p>
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", fontWeight: 500 }}>{awayUsedMin} / {AWAY_LIMIT_MIN} min</p>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div>
            <p style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--muted-foreground)", marginBottom: "10px" }}>
              Quick Actions
            </p>
            <div className="grid grid-cols-2 gap-3">
              <QuickAction icon={<MapPin size={18} />} label="Find a Desk" sub="Browse seat map" color="#185FA5" onClick={() => onNavigate("map")} />
              <QuickAction icon={<Clock size={18} />} label="QR Check-In" sub="Scan to confirm" color="#0F6E56" onClick={() => onNavigate("qr")} />
              <QuickAction icon={<Calendar size={18} />} label="My History" sub="Past sessions" color="#6B4E9E" onClick={() => onNavigate("history")} />
              <QuickAction
                icon={<Coffee size={18} />}
                label="Away Mode"
                sub={session ? "Step out safely" : "Check in first"}
                color="#D4860B"
                onClick={() => session && onNavigate("away")}
              />
            </div>
          </div>

          {/* Notifications sneak peek */}
          {notifications.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <p style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--muted-foreground)" }}>Alerts</p>
                <button onClick={() => onNavigate("notifications")} style={{ fontSize: "11px", color: "var(--primary)" }}>See all</button>
              </div>
              <div className="flex flex-col gap-2">
                {notifications.map((n, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg"
                    style={{ background: n.type === "danger" ? "#A32D2D10" : "#D4860B10", border: `1px solid ${n.type === "danger" ? "#A32D2D30" : "#D4860B30"}` }}>
                    <AlertTriangle size={13} style={{ color: n.type === "danger" ? "#A32D2D" : "#D4860B", marginTop: "1px" }} />
                    <div className="flex-1 min-w-0">
                      <p style={{ fontSize: "12px", color: "var(--foreground)" }}>{n.text}</p>
                      <p style={{ fontSize: "10px", color: "var(--muted-foreground)", marginTop: "2px", fontFamily: "var(--font-mono)" }}>{n.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent sessions */}
          {recentSessions.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <p style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--muted-foreground)" }}>Recent Sessions</p>
                <button onClick={() => onNavigate("history")} style={{ fontSize: "11px", color: "var(--primary)" }}>View all</button>
              </div>
              <div className="rounded-xl overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
                {recentSessions.map((s, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3"
                    style={{ borderBottom: i < recentSessions.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: s.status === "active" ? "#E6F1FB" : "var(--muted)" }}>
                      <Clock size={12} style={{ color: s.status === "active" ? "#185FA5" : "var(--muted-foreground)" }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p style={{ fontSize: "13px", fontWeight: 500 }}>{s.date}</p>
                      <p style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--muted-foreground)" }}>Desk {s.desk} · {s.duration}</p>
                    </div>
                    {s.status === "active" && (
                      <span className="px-2 py-0.5 rounded-full" style={{ background: "#185FA520", color: "#185FA5", fontSize: "10px", fontWeight: 600 }}>
                        LIVE
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function QuickAction({ icon, label, sub, color, onClick }: { icon: React.ReactNode; label: string; sub: string; color: string; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="flex flex-col items-start gap-2 p-4 rounded-xl text-left transition-all hover:scale-[1.02] active:scale-[0.98]"
      style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: color + "18" }}>
        <span style={{ color }}>{icon}</span>
      </div>
      <div>
        <p style={{ fontSize: "13px", fontWeight: 500 }}>{label}</p>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{sub}</p>
      </div>
    </button>
  );
}
