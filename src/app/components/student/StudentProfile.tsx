import { useState, useEffect } from "react";
import { Bell, Shield, LogOut, ChevronRight, User, BookOpen, AlertTriangle } from "lucide-react";
import { getMe, BackendUser } from "../../../api";

type StudentScreen = "dashboard" | "map" | "qr" | "session" | "away" | "history" | "profile" | "notifications";

interface Props {
  studentName: string;
  rollNo: string;
  onLogout: () => void;
  onNavigate: (s: StudentScreen) => void;
}

interface ProfileStats {
  email: string;
  totalSessions: number;
  totalStudyHours: number;
  violations: number;
  streak: number;
  createdAt?: string;
}

export function StudentProfile({ studentName, rollNo, onLogout, onNavigate }: Props) {
  const [notifExpiry, setNotifExpiry] = useState(true);
  const [notifAway, setNotifAway] = useState(true);
  const [notifSweep, setNotifSweep] = useState(false);
  const [stats, setStats] = useState<ProfileStats | null>(null);

  const initials = studentName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  useEffect(() => {
    getMe()
      .then(res => {
        const u = res.data as BackendUser & { totalSessions?: number; totalStudyHours?: number; violations?: number; createdAt?: string };
        setStats({
          email: u.email,
          totalSessions: (u as any).totalSessions || 0,
          totalStudyHours: (u as any).totalStudyHours || 0,
          violations: (u as any).violations || 0,
          streak: u.streak || 0,
          createdAt: (u as any).createdAt,
        });
      })
      .catch(() => setStats(null));
  }, []);

  const memberSince = stats?.createdAt
    ? new Date(stats.createdAt).toLocaleDateString([], { month: "short", year: "numeric" })
    : "—";

  return (
    <div className="flex flex-col gap-5 p-5">
      <div className="pt-2">
        <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>Profile</h1>
      </div>

      {/* Avatar card */}
      <div className="rounded-2xl p-5 flex items-center gap-4" style={{ background: "var(--primary)" }}>
        <div className="w-16 h-16 rounded-full flex items-center justify-center shrink-0" style={{ background: "rgba(255,255,255,0.2)" }}>
          <span style={{ color: "white", fontSize: "22px", fontWeight: 700, fontFamily: "var(--font-mono)" }}>{initials}</span>
        </div>
        <div>
          <p style={{ color: "white", fontSize: "17px", fontWeight: 600 }}>{studentName}</p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "rgba(255,255,255,0.7)", marginTop: "2px" }}>{rollNo}</p>
          {stats && stats.streak > 0 && (
            <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.6)", marginTop: "4px" }}>🔥 {stats.streak}-day streak</p>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Sessions", value: stats ? String(stats.totalSessions) : "—", color: "#185FA5" },
          { label: "Hours", value: stats ? stats.totalStudyHours.toFixed(1) : "—", color: "#0F6E56" },
          { label: "Violations", value: stats ? String(stats.violations) : "—", color: "#A32D2D" },
        ].map(s => (
          <div key={s.label} className="rounded-xl p-3 text-center" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
            <p style={{ fontFamily: "var(--font-mono)", fontSize: "20px", fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.value}</p>
            <p style={{ fontSize: "10px", color: "var(--muted-foreground)", marginTop: "4px" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Account info */}
      <Section title="Account">
        <InfoRow icon={<User size={14} />} label="Full Name" value={studentName} />
        <InfoRow icon={<BookOpen size={14} />} label="Roll Number" value={rollNo} mono />
        <InfoRow icon={<BookOpen size={14} />} label="Email" value={stats?.email || "—"} />
        <InfoRow icon={<Shield size={14} />} label="Member since" value={memberSince} />
      </Section>

      {/* Notifications */}
      <Section title="Notifications">
        <ToggleRow
          icon={<Bell size={14} />}
          label="Session expiry alerts"
          description="30 min before your session ends"
          value={notifExpiry}
          onChange={setNotifExpiry}
        />
        <ToggleRow
          icon={<AlertTriangle size={14} />}
          label="Away mode warnings"
          description="When 5 min of away time remains"
          value={notifAway}
          onChange={setNotifAway}
        />
        <ToggleRow
          icon={<Bell size={14} />}
          label="Sweep notifications"
          description="When a sweep job runs"
          value={notifSweep}
          onChange={setNotifSweep}
        />
      </Section>

      {/* Actions */}
      <Section title="More">
        <button onClick={() => onNavigate("history")}
          className="w-full flex items-center justify-between px-4 py-3"
          style={{ borderBottom: "1px solid var(--border)" }}>
          <div className="flex items-center gap-3">
            <BookOpen size={14} style={{ color: "var(--muted-foreground)" }} />
            <span style={{ fontSize: "13px" }}>Booking History</span>
          </div>
          <ChevronRight size={14} style={{ color: "var(--muted-foreground)" }} />
        </button>
        <button onClick={() => onNavigate("notifications")}
          className="w-full flex items-center justify-between px-4 py-3"
          style={{ borderBottom: "1px solid var(--border)" }}>
          <div className="flex items-center gap-3">
            <Bell size={14} style={{ color: "var(--muted-foreground)" }} />
            <span style={{ fontSize: "13px" }}>Notifications</span>
          </div>
          <ChevronRight size={14} style={{ color: "var(--muted-foreground)" }} />
        </button>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 transition-colors"
          onMouseEnter={e => (e.currentTarget.style.background = "#A32D2D10")}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
        >
          <LogOut size={14} style={{ color: "#A32D2D" }} />
          <span style={{ fontSize: "13px", color: "#A32D2D", fontWeight: 500 }}>Sign Out</span>
        </button>
      </Section>

      <p className="text-center pb-4" style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>
        DeskGuard Student Portal · v2.1.0
      </p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", color: "var(--muted-foreground)", marginBottom: "8px" }}>
        {title}
      </p>
      <div className="rounded-xl overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
        {children}
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value, mono }: { icon: React.ReactNode; label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
      <div className="flex items-center gap-3">
        <span style={{ color: "var(--muted-foreground)" }}>{icon}</span>
        <span style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>{label}</span>
      </div>
      <span style={{ fontSize: "13px", fontFamily: mono ? "var(--font-mono)" : "var(--font-sans)", fontWeight: 500 }}>{value}</span>
    </div>
  );
}

function ToggleRow({ icon, label, description, value, onChange }: { icon: React.ReactNode; label: string; description: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
      <div className="flex items-start gap-3">
        <span style={{ color: "var(--muted-foreground)", marginTop: "2px" }}>{icon}</span>
        <div>
          <p style={{ fontSize: "13px" }}>{label}</p>
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginTop: "1px" }}>{description}</p>
        </div>
      </div>
      <button onClick={() => onChange(!value)}
        className="shrink-0 w-10 h-5 rounded-full relative transition-colors ml-3"
        style={{ background: value ? "var(--primary)" : "var(--muted-foreground)" }}>
        <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform"
          style={{ transform: `translateX(${value ? "22px" : "2px"})` }} />
      </button>
    </div>
  );
}
