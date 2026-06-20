import { useState, useEffect } from "react";
import { Coffee, LogOut, Bell, Clock, MapPin, AlertTriangle, ArrowLeft } from "lucide-react";
import { MySession } from "./StudentPortal";
import { checkOut as apiCheckOut } from "../../../api";

type StudentScreen = "dashboard" | "map" | "qr" | "session" | "away" | "history" | "profile" | "notifications";

interface Props {
  session: MySession;
  onNavigate: (s: StudentScreen) => void;
  onUpdate: () => void;
}

const TOTAL_SECONDS = 2 * 60 * 60; // 2 hours
const AWAY_LIMIT_SECONDS = 20 * 60;

function fmt(s: number) {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function fmtClock(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ActiveSession({ session, onNavigate, onUpdate }: Props) {
  const [now, setNow] = useState(new Date());
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const checkinDate = new Date(session.checkinTime);
  const elapsedSec = (now.getTime() - checkinDate.getTime()) / 1000;
  const remaining = Math.max(0, TOTAL_SECONDS - elapsedSec);
  const pct = Math.min(100, (elapsedSec / TOTAL_SECONDS) * 100);
  const expiresAt = new Date(checkinDate.getTime() + TOTAL_SECONDS * 1000);

  const awayUsedSec = session.awayUsedSeconds + (session.awayStart ? (now.getTime() - new Date(session.awayStart).getTime()) / 1000 : 0);
  const awayRemainingSec = Math.max(0, AWAY_LIMIT_SECONDS - awayUsedSec);
  const awayPct = Math.min(100, (awayUsedSec / AWAY_LIMIT_SECONDS) * 100);

  const isWarning = remaining < 30 * 60;
  const isDanger = remaining < 10 * 60;
  const statusColor = isDanger ? "#A32D2D" : isWarning ? "#D4860B" : "#0F6E56";

  const r = 54;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct / 100);

  const handleCheckout = async () => {
    setLoading(true);
    try {
      await apiCheckOut();
      setShowConfirm(false);
      onUpdate();
      onNavigate("dashboard");
    } catch {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 p-5">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => onNavigate("dashboard")} style={{ color: "var(--muted-foreground)" }} className="transition-opacity hover:opacity-70">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>Active Session</h1>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>Your current library session</p>
        </div>
      </div>

      {/* Timer ring */}
      <div className="flex flex-col items-center py-6">
        <div className="relative" style={{ width: "140px", height: "140px" }}>
          <svg width="140" height="140" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="70" cy="70" r={r} fill="none" stroke="var(--muted)" strokeWidth="8" />
            <circle
              cx="70" cy="70" r={r} fill="none"
              stroke={statusColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 1s linear, stroke 0.5s" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p style={{ fontFamily: "var(--font-mono)", fontSize: "22px", fontWeight: 700, color: statusColor, lineHeight: 1 }}>
              {fmt(remaining)}
            </p>
            <p style={{ fontSize: "10px", color: "var(--muted-foreground)", marginTop: "4px", textTransform: "uppercase", letterSpacing: "0.05em" }}>remaining</p>
          </div>
        </div>

        {isWarning && (
          <div className="flex items-center gap-2 mt-3 px-4 py-2 rounded-full"
            style={{ background: isDanger ? "#A32D2D15" : "#D4860B15" }}>
            <AlertTriangle size={12} style={{ color: statusColor }} />
            <p style={{ fontSize: "12px", color: statusColor, fontWeight: 500 }}>
              {isDanger ? "Session ending soon!" : "Less than 30 minutes left"}
            </p>
          </div>
        )}
      </div>

      {/* Session info */}
      <div className="rounded-xl overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)", background: "var(--muted)" }}>
          <p style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--muted-foreground)" }}>Session Details</p>
        </div>
        <div className="divide-y" style={{ borderColor: "var(--border)" }}>
          {[
            { icon: <MapPin size={14} />, label: "Desk", value: `${session.deskId}${session.wing ? ` · ${session.wing} Wing` : ""}` },
            { icon: <Clock size={14} />, label: "Check-in", value: fmtClock(checkinDate) },
            { icon: <Clock size={14} />, label: "Expires at", value: fmtClock(expiresAt) },
            { icon: <Clock size={14} />, label: "Elapsed", value: fmt(elapsedSec) },
          ].map(row => (
            <div key={row.label} className="flex items-center gap-3 px-4 py-3"
              style={{ borderBottom: "1px solid var(--border)" }}>
              <span style={{ color: "var(--muted-foreground)" }}>{row.icon}</span>
              <span style={{ flex: 1, fontSize: "13px", color: "var(--muted-foreground)" }}>{row.label}</span>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "13px", fontWeight: 500 }}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Away time */}
      <div className="rounded-xl p-4" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
        <div className="flex items-center justify-between mb-3">
          <p style={{ fontSize: "13px", fontWeight: 500 }}>Away Time Used</p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--muted-foreground)" }}>
            {Math.floor(awayUsedSec / 60)} / 20 min
          </p>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--muted)" }}>
          <div className="h-full rounded-full" style={{ width: `${awayPct}%`, background: "#D4860B" }} />
        </div>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginTop: "6px" }}>
          {Math.floor(awayRemainingSec / 60)} minutes remaining for away trips
        </p>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2.5 pb-4">
        <button onClick={() => onNavigate("away")}
          className="w-full py-3.5 rounded-xl flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
          style={{ background: "#D4860B20", color: "#D4860B", fontSize: "14px", fontWeight: 500 }}>
          <Coffee size={16} />
          Go Away Mode
        </button>
        <button onClick={() => onNavigate("notifications")}
          className="w-full py-3 rounded-xl flex items-center justify-center gap-2"
          style={{ background: "var(--card)", border: "1px solid var(--border)", color: "var(--foreground)", fontSize: "13px" }}>
          <Bell size={14} />
          Set Expiry Reminder
        </button>
        <button onClick={() => setShowConfirm(true)}
          className="w-full py-3 rounded-xl flex items-center justify-center gap-2 transition-opacity hover:opacity-80"
          style={{ background: "#A32D2D15", color: "#A32D2D", fontSize: "13px", fontWeight: 500 }}>
          <LogOut size={14} />
          Check Out
        </button>
      </div>

      {/* Confirm modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-end" style={{ background: "rgba(0,0,0,0.5)" }}>
          <div className="w-full rounded-t-2xl p-6" style={{ background: "var(--card)" }}>
            <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: "var(--border)" }} />
            <h2 style={{ fontSize: "17px", fontWeight: 600, marginBottom: "6px" }}>End Session?</h2>
            <p style={{ fontSize: "13px", color: "var(--muted-foreground)", marginBottom: "20px", lineHeight: 1.6 }}>
              You've used {fmt(elapsedSec)} of your 2h session. Your desk will be freed immediately.
            </p>
            <div className="flex gap-2.5">
              <button onClick={() => setShowConfirm(false)} disabled={loading}
                className="flex-1 py-3 rounded-xl"
                style={{ background: "var(--muted)", color: "var(--foreground)", fontSize: "14px", fontWeight: 500 }}>
                Cancel
              </button>
              <button onClick={handleCheckout} disabled={loading}
                className="flex-1 py-3 rounded-xl"
                style={{ background: "#A32D2D", color: "white", fontSize: "14px", fontWeight: 500, opacity: loading ? 0.7 : 1 }}>
                {loading ? "Checking out..." : "Check Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
