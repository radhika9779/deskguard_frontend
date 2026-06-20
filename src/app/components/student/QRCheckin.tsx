import { useState } from "react";
import { CheckCircle, RefreshCw, Scan, MapPin, AlertCircle } from "lucide-react";
import { getAllDesks, checkIn, Desk } from "../../../api";

type StudentScreen = "dashboard" | "map" | "qr" | "session" | "away" | "history" | "profile" | "notifications";

interface Props {
  rollNo: string;
  hasSession: boolean;
  onCheckinSuccess: () => void;
  onNavigate: (s: StudentScreen) => void;
}

type Stage = "scan" | "confirm" | "success";

export function QRCheckin({ rollNo, hasSession, onCheckinSuccess, onNavigate }: Props) {
  const [stage, setStage] = useState<Stage>("scan");
  const [deskId, setDeskId] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (hasSession) {
    return (
      <div className="flex flex-col gap-5 p-5">
        <div className="pt-2">
          <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>QR Check-In</h1>
        </div>
        <div className="rounded-xl p-5 flex flex-col items-center gap-3" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <AlertCircle size={28} color="#D4860B" />
          <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center" }}>
            You already have an active session. Check out first before scanning a new desk.
          </p>
          <button onClick={() => onNavigate("session")}
            className="px-4 py-2 rounded-lg" style={{ background: "var(--primary)", color: "white", fontSize: "13px", fontWeight: 500 }}>
            View My Session
          </button>
        </div>
      </div>
    );
  }

  // Simulate scanning a QR — pick a random free desk from the backend
  const handleScan = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await getAllDesks();
      const free = (res.data as Desk[]).filter(d => d.status === "free");
      if (free.length === 0) {
        setError("No free desks available right now.");
        setLoading(false);
        return;
      }
      const pick = free[Math.floor(Math.random() * free.length)];
      setDeskId(pick.deskId);
      setStage("confirm");
    } catch {
      setError("Could not reach server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  // Manual entry — verify desk exists and is free
  const handleManual = async () => {
    if (!manualInput.trim()) return;
    setError("");
    setLoading(true);
    try {
      const res = await getAllDesks();
      const desk = (res.data as Desk[]).find(d => d.deskId.toUpperCase() === manualInput.trim().toUpperCase());
      if (!desk) {
        setError(`Desk ${manualInput.toUpperCase()} not found.`);
      } else if (desk.status !== "free") {
        setError(`Desk ${desk.deskId} is currently ${desk.status}.`);
      } else {
        setDeskId(desk.deskId);
        setStage("confirm");
      }
    } catch {
      setError("Could not reach server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!deskId) return;
    setError("");
    setLoading(true);
    try {
      await checkIn(deskId);
      setStage("success");
      setTimeout(() => {
        onCheckinSuccess();
        onNavigate("session");
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || "Check-in failed");
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 p-5">
      <div className="pt-2">
        <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>QR Check-In</h1>
        <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>Scan the desk QR code to begin your session</p>
      </div>

      {error && (
        <div className="rounded-lg p-3" style={{ background: "#A32D2D10", border: "1px solid #A32D2D30" }}>
          <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>
        </div>
      )}

      {stage === "scan" && (
        <>
          {/* QR Viewfinder */}
          <div className="flex flex-col items-center justify-center gap-5">
            <div className="relative w-full max-w-xs aspect-square rounded-2xl overflow-hidden" style={{ background: "#0A0A0A" }}>
              {/* Corner brackets */}
              {[["top-3 left-3", "border-t-2 border-l-2 rounded-tl-lg"], ["top-3 right-3", "border-t-2 border-r-2 rounded-tr-lg"], ["bottom-3 left-3", "border-b-2 border-l-2 rounded-bl-lg"], ["bottom-3 right-3", "border-b-2 border-r-2 rounded-br-lg"]].map(([pos, cls], i) => (
                <div key={i} className={`absolute ${pos} w-8 h-8 ${cls}`} style={{ borderColor: "var(--primary)" }} />
              ))}
              {/* Scan line */}
              <div className="absolute left-4 right-4" style={{ top: "50%", height: "2px", background: "var(--primary)", opacity: 0.8, boxShadow: "0 0 8px var(--primary)" }} />
              {/* QR placeholder grid */}
              <div className="absolute inset-6 grid grid-cols-7 grid-rows-7 gap-0.5 opacity-20">
                {Array.from({ length: 49 }).map((_, i) => (
                  <div key={i} className="rounded-sm" style={{ background: Math.random() > 0.5 ? "white" : "transparent" }} />
                ))}
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <Scan size={32} color="rgba(255,255,255,0.15)" />
              </div>
            </div>

            <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center", maxWidth: "240px", lineHeight: 1.6 }}>
              Point your camera at the QR code on the desk label
            </p>

            {/* Simulate scan for demo */}
            <button onClick={handleScan} disabled={loading}
              className="w-full max-w-xs py-3.5 rounded-xl flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
              style={{ background: "var(--primary)", color: "white", fontSize: "14px", fontWeight: 500, opacity: loading ? 0.7 : 1 }}>
              <Scan size={16} />
              {loading ? "Scanning..." : "Simulate Scan (Demo)"}
            </button>
          </div>

          {/* Manual entry */}
          <div className="rounded-xl p-4" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
            <p style={{ fontSize: "12px", fontWeight: 500, marginBottom: "8px" }}>Enter Desk ID manually</p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. A03"
                value={manualInput}
                onChange={e => setManualInput(e.target.value)}
                className="flex-1 rounded-lg px-3 py-2"
                style={{ background: "var(--input-background)", border: "1px solid var(--border)", fontSize: "13px", fontFamily: "var(--font-mono)", outline: "none" }}
              />
              <button onClick={handleManual} disabled={loading}
                className="px-4 py-2 rounded-lg"
                style={{ background: "var(--secondary)", color: "var(--primary)", fontSize: "13px", fontWeight: 500 }}>
                Go
              </button>
            </div>
          </div>
        </>
      )}

      {stage === "confirm" && deskId && (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl p-5" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
            <p style={{ fontSize: "11px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "16px" }}>Desk Detected</p>
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-xl flex items-center justify-center" style={{ background: "#E6F1FB" }}>
                <MapPin size={22} color="#185FA5" />
              </div>
              <div>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "24px", fontWeight: 700, color: "var(--primary)" }}>{deskId}</p>
                <p style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>Central Library</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
              {[
                { label: "Student", value: rollNo },
                { label: "Session Limit", value: "2 hours" },
                { label: "Away Limit", value: "20 minutes" },
                { label: "Check-in Time", value: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
              ].map(r => (
                <div key={r.label} className="rounded-lg p-2.5" style={{ background: "var(--muted)" }}>
                  <p style={{ fontSize: "10px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{r.label}</p>
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 500, marginTop: "2px" }}>{r.value}</p>
                </div>
              ))}
            </div>

            <button onClick={handleConfirm} disabled={loading}
              className="w-full py-3.5 rounded-xl flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
              style={{ background: "#0F6E56", color: "white", fontSize: "14px", fontWeight: 500, opacity: loading ? 0.7 : 1 }}>
              <CheckCircle size={16} />
              {loading ? "Checking in..." : "Confirm Check-In"}
            </button>
            <button onClick={() => { setStage("scan"); setError(""); setDeskId(null); }}
              className="w-full py-2.5 mt-2 rounded-xl flex items-center justify-center gap-2"
              style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
              <RefreshCw size={13} /> Scan Again
            </button>
          </div>
        </div>
      )}

      {stage === "success" && (
        <div className="flex flex-col items-center justify-center gap-4 py-10">
          <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "#E8F5F1" }}>
            <CheckCircle size={40} color="#0F6E56" />
          </div>
          <div className="text-center">
            <p style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.01em" }}>Checked In!</p>
            <p style={{ fontSize: "13px", color: "var(--muted-foreground)", marginTop: "4px" }}>
              Desk {deskId} is now yours. Session started.
            </p>
          </div>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>Redirecting to session…</p>
        </div>
      )}
    </div>
  );
}
