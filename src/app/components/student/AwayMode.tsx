import { useState, useEffect } from "react";
import { Coffee, ArrowLeftCircle, AlertTriangle, Clock } from "lucide-react";
import { MySession } from "./StudentPortal";
import { goAway as apiGoAway, comeBack as apiComeBack } from "../../../api";

type StudentScreen = "dashboard" | "map" | "qr" | "session" | "away" | "history" | "profile" | "notifications";

interface Props {
  session: MySession;
  onNavigate: (s: StudentScreen) => void;
  onUpdate: () => void;
}

const AWAY_LIMIT_SECONDS = 20 * 60;

function fmt(s: number) {
  s = Math.max(0, Math.floor(s));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function AwayMode({ session, onNavigate, onUpdate }: Props) {
  const [now, setNow] = useState(new Date());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isAway = session.status === "away";

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const awayUsedSec = session.awayUsedSeconds + (isAway && session.awayStart ? (now.getTime() - new Date(session.awayStart).getTime()) / 1000 : 0);
  const remaining = Math.max(0, AWAY_LIMIT_SECONDS - awayUsedSec);
  const pct = Math.min(100, (awayUsedSec / AWAY_LIMIT_SECONDS) * 100);
  const isDanger = remaining < 5 * 60;

  const r = 64;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct / 100);

  const handleStartAway = async () => {
    setLoading(true);
    setError("");
    try {
      await apiGoAway();
      onUpdate();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not start away mode");
    } finally {
      setLoading(false);
    }
  };

  const handleReturn = async () => {
    setLoading(true);
    setError("");
    try {
      await apiComeBack();
      onUpdate();
      onNavigate("session");
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not return from away mode");
      setLoading(false);
    }
  };

  if (!isAway) {
    // Pre-away confirmation screen
    return (
      <div className="flex flex-col gap-6 p-5 min-h-screen" style={{ background: "#FFF8EE" }}>
        <div className="pt-2">
          <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>Away Mode</h1>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>Step away without losing your desk</p>
        </div>

        <div className="flex flex-col items-center justify-center flex-1 gap-5">
          <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "#D4860B20" }}>
            <Coffee size={36} color="#D4860B" />
          </div>
          <div className="text-center max-w-xs">
            <p style={{ fontSize: "16px", fontWeight: 600 }}>Going somewhere?</p>
            <p style={{ fontSize: "13px", color: "var(--muted-foreground)", marginTop: "8px", lineHeight: 1.6 }}>
              Activate Away Mode to pause your session for up to 20 minutes. Your desk stays reserved — but the clock keeps running.
            </p>
          </div>

          {error && <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>}

          <div className="w-full max-w-xs rounded-xl p-4" style={{ background: "white", border: "1px solid #D4860B30" }}>
            <div className="flex items-center gap-2 mb-2">
              <Clock size={13} color="#D4860B" />
              <p style={{ fontSize: "12px", fontWeight: 500 }}>Away budget remaining</p>
            </div>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: "20px", fontWeight: 700, color: "#D4860B" }}>
              {Math.floor((AWAY_LIMIT_SECONDS - session.awayUsedSeconds) / 60)} min
            </p>
          </div>

          <button onClick={handleStartAway} disabled={loading}
            className="w-full max-w-xs py-3.5 rounded-xl flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
            style={{ background: "#D4860B", color: "white", fontSize: "14px", fontWeight: 500, opacity: loading ? 0.7 : 1 }}>
            <Coffee size={16} />
            {loading ? "Starting..." : "Start Away Mode"}
          </button>
          <button onClick={() => onNavigate("session")} disabled={loading}
            className="text-center" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // Active away countdown screen
  return (
    <div className="flex flex-col gap-6 p-5 min-h-screen" style={{ background: isDanger ? "#FCEBEB" : "#FFF8EE" }}>
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => onNavigate("session")} style={{ color: "var(--muted-foreground)" }} className="transition-opacity hover:opacity-70">
          <ArrowLeftCircle size={18} />
        </button>
        <div>
          <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>You're Away</h1>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>Desk {session.deskId} is being held for you</p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center flex-1 gap-6">
        <div className="relative" style={{ width: "160px", height: "160px" }}>
          <svg width="160" height="160" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="80" cy="80" r={r} fill="none" stroke="white" strokeWidth="10" />
            <circle
              cx="80" cy="80" r={r} fill="none"
              stroke={isDanger ? "#A32D2D" : "#D4860B"}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 1s linear, stroke 0.5s" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p style={{ fontFamily: "var(--font-mono)", fontSize: "26px", fontWeight: 700, color: isDanger ? "#A32D2D" : "#D4860B" }}>
              {fmt(remaining)}
            </p>
            <p style={{ fontSize: "10px", color: "var(--muted-foreground)", marginTop: "4px", textTransform: "uppercase", letterSpacing: "0.05em" }}>remaining</p>
          </div>
        </div>

        {isDanger && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-full" style={{ background: "#A32D2D15" }}>
            <AlertTriangle size={13} color="#A32D2D" />
            <p style={{ fontSize: "12px", color: "#A32D2D", fontWeight: 500 }}>
              Hurry! Desk will be released soon
            </p>
          </div>
        )}

        {error && <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>}

        <div className="w-full max-w-xs rounded-xl p-4" style={{ background: "white", border: "1px solid var(--border)" }}>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", textAlign: "center", lineHeight: 1.6 }}>
            If you don't return before the timer ends, your desk will be automatically marked <strong>abandoned</strong> and freed for other students.
          </p>
        </div>

        <button onClick={handleReturn} disabled={loading}
          className="w-full max-w-xs py-3.5 rounded-xl flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
          style={{ background: "var(--primary)", color: "white", fontSize: "14px", fontWeight: 500, opacity: loading ? 0.7 : 1 }}>
          <ArrowLeftCircle size={16} />
          {loading ? "Returning..." : "I'm Back — Resume Session"}
        </button>
      </div>
    </div>
  );
}
