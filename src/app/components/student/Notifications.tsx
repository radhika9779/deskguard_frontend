import { useState, useEffect } from "react";
import { Bell, AlertTriangle, Clock, CheckCircle, Info, Coffee, ArrowLeft } from "lucide-react";
import { MySession } from "./StudentPortal";

type StudentScreen = "dashboard" | "map" | "qr" | "session" | "away" | "history" | "profile" | "notifications";

interface Props {
  session: MySession | null;
  onNavigate: (s: StudentScreen) => void;
}

interface LiveNotification {
  id: string;
  type: "warning" | "danger" | "info" | "success";
  title: string;
  body: string;
}

const typeConfig: Record<LiveNotification["type"], { color: string; bg: string; icon: React.ReactNode }> = {
  danger:  { color: "#A32D2D", bg: "#A32D2D10", icon: <AlertTriangle size={15} /> },
  warning: { color: "#D4860B", bg: "#D4860B10", icon: <Clock size={15} /> },
  success: { color: "#0F6E56", bg: "#0F6E5610", icon: <CheckCircle size={15} /> },
  info:    { color: "#185FA5", bg: "#185FA510", icon: <Info size={15} /> },
};

const SESSION_LIMIT_MIN = 120;
const AWAY_LIMIT_MIN = 20;

export function Notifications({ session, onNavigate }: Props) {
  const [now, setNow] = useState(new Date());
  const [reminderOn, setReminderOn] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const notifs: LiveNotification[] = [];

  if (session) {
    const checkin = new Date(session.checkinTime);
    const elapsedMin = (now.getTime() - checkin.getTime()) / 60000;
    const remainingMin = SESSION_LIMIT_MIN - elapsedMin;

    if (session.status === "away" && session.awayStart) {
      const awayUsedSec = session.awayUsedSeconds + (now.getTime() - new Date(session.awayStart).getTime()) / 1000;
      const awayRemainingMin = AWAY_LIMIT_MIN - awayUsedSec / 60;
      if (awayRemainingMin <= 5) {
        notifs.push({
          id: "away-critical",
          type: "danger",
          title: "Away timer critical",
          body: `Only ${Math.max(0, Math.round(awayRemainingMin))} minute(s) of away time remaining. Return to your desk to avoid losing it.`,
        });
      } else {
        notifs.push({
          id: "away-active",
          type: "info",
          title: "Away mode active",
          body: `${Math.round(awayRemainingMin)} minutes of away time remaining.`,
        });
      }
    }

    if (remainingMin <= 30 && remainingMin > 0) {
      notifs.push({
        id: "session-expiring",
        type: "warning",
        title: "Session expiring soon",
        body: `Your session at desk ${session.deskId} expires in ${Math.round(remainingMin)} minutes.`,
      });
    }

    if (remainingMin <= 0) {
      notifs.push({
        id: "session-expired",
        type: "danger",
        title: "Session limit reached",
        body: `Your session at desk ${session.deskId} has passed the 2-hour limit. It may be flagged by the librarian sweep.`,
      });
    }

    if (notifs.length === 0) {
      notifs.push({
        id: "session-ok",
        type: "success",
        title: "Session on track",
        body: `Desk ${session.deskId} · ${Math.round(remainingMin)} minutes remaining. No action needed.`,
      });
    }
  }

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => onNavigate("dashboard")} style={{ color: "var(--muted-foreground)" }} className="transition-opacity hover:opacity-70">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>Notifications</h1>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>
            {session ? "Live alerts based on your current session" : "No active session — alerts appear once you check in"}
          </p>
        </div>
      </div>

      {/* Expiry reminder toggle */}
      <div className="rounded-xl p-4 flex items-center justify-between" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
        <div className="flex items-center gap-3">
          <Bell size={16} style={{ color: "var(--muted-foreground)" }} />
          <div>
            <p style={{ fontSize: "13px", fontWeight: 500 }}>Expiry reminder</p>
            <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>Get a heads-up 30 min before your session ends</p>
          </div>
        </div>
        <button
          onClick={() => setReminderOn(!reminderOn)}
          className="shrink-0 w-10 h-5 rounded-full relative transition-colors"
          style={{ background: reminderOn ? "var(--primary)" : "var(--muted-foreground)" }}
        >
          <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform" style={{ transform: `translateX(${reminderOn ? "22px" : "2px"})` }} />
        </button>
      </div>

      {/* Live notifications */}
      <div className="flex flex-col gap-2.5 pb-4">
        {notifs.map(n => {
          const cfg = typeConfig[n.type];
          return (
            <div key={n.id} className="rounded-xl p-4" style={{ background: cfg.bg, border: `1px solid ${cfg.color}30` }}>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ background: cfg.color + "20" }}>
                  <span style={{ color: cfg.color }}>{cfg.icon}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--foreground)" }}>{n.title}</p>
                  <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "3px", lineHeight: 1.5 }}>{n.body}</p>
                </div>
              </div>
            </div>
          );
        })}

        {notifs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: "var(--muted)" }}>
              <Coffee size={22} style={{ color: "var(--muted-foreground)" }} />
            </div>
            <p style={{ fontSize: "14px", fontWeight: 500 }}>All quiet</p>
            <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>Check in to a desk to start seeing live alerts.</p>
          </div>
        )}
      </div>
    </div>
  );
}
