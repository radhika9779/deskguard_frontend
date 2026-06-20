import { useState, useEffect, useCallback } from "react";
import { X, CheckCircle, Clock } from "lucide-react";
import { getAllDesks, checkIn, Desk } from "../../../api";

type SeatStatus = "available" | "occupied" | "away" | "mine" | "abandoned";
type StudentScreen = "dashboard" | "map" | "qr" | "session" | "away" | "history" | "profile" | "notifications";

interface Seat {
  id: string;
  status: SeatStatus;
  student?: string;
  duration?: string;
  wing: string;
}

interface Props {
  hasSession: boolean;
  myDeskId?: string;
  onNavigate: (s: StudentScreen) => void;
  onCheckedIn: () => void;
}

const seatColors: Record<SeatStatus, { bg: string; border: string; text: string; label: string }> = {
  available: { bg: "#E8F5F110", border: "#0F6E56", text: "#0F6E56", label: "Available" },
  occupied:  { bg: "#A32D2D10", border: "#A32D2D", text: "#A32D2D", label: "Occupied" },
  away:      { bg: "#D4860B10", border: "#D4860B", text: "#D4860B", label: "Away" },
  mine:      { bg: "#185FA520", border: "#185FA5", text: "#185FA5", label: "My Desk" },
  abandoned: { bg: "#88878010", border: "#888780", text: "#5F5E5A", label: "Abandoned" },
};

function fmtElapsed(checkinTime: string) {
  const mins = Math.floor((Date.now() - new Date(checkinTime).getTime()) / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function SeatMap({ hasSession, myDeskId, onNavigate, onCheckedIn }: Props) {
  const [selected, setSelected] = useState<Seat | null>(null);
  const [filterZone, setFilterZone] = useState("All");
  const [filterStatus, setFilterStatus] = useState<"all" | "available">("all");
  const [zones, setZones] = useState<{ name: string; seats: Seat[] }[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [error, setError] = useState("");

  const fetchDesks = useCallback(async () => {
    try {
      const res = await getAllDesks();
      const desks: Desk[] = res.data;
      const byWing: Record<string, Seat[]> = {};
      desks.forEach(d => {
        let status: SeatStatus = "available";
        let studentName: string | undefined;
        let duration: string | undefined;

        if (d.deskId === myDeskId) {
          status = "mine";
        } else if (d.status === "occupied") {
          status = "occupied";
        } else if (d.status === "away") {
          status = "away";
        } else if (d.status === "abandoned") {
          status = "abandoned";
        }

        if (d.currentSession && typeof d.currentSession === "object") {
          const cs = d.currentSession;
          if (cs.student && typeof cs.student === "object") studentName = (cs.student as any).name;
          if (cs.checkinTime) duration = fmtElapsed(cs.checkinTime);
        }

        const seat: Seat = { id: d.deskId, status, student: studentName, duration, wing: `${d.wing} Wing` };
        if (!byWing[seat.wing]) byWing[seat.wing] = [];
        byWing[seat.wing].push(seat);
      });

      setZones(Object.entries(byWing).map(([name, seats]) => ({ name, seats })));
    } catch {
      setError("Could not load desks. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, [myDeskId]);

  useEffect(() => {
    fetchDesks();
    const interval = setInterval(fetchDesks, 15000);
    return () => clearInterval(interval);
  }, [fetchDesks]);

  const allZones = ["All", ...zones.map(z => z.name)];
  const visibleZones = zones.filter(z => filterZone === "All" || z.name === filterZone);

  const totalCounts = { available: 0, occupied: 0, away: 0 };
  zones.forEach(z => z.seats.forEach(s => {
    if (s.status === "available") totalCounts.available++;
    else if (s.status === "occupied" || s.status === "mine") totalCounts.occupied++;
    else if (s.status === "away") totalCounts.away++;
  }));

  const handleBook = async () => {
    if (!selected) return;
    setCheckingIn(true);
    setError("");
    try {
      await checkIn(selected.id);
      onCheckedIn();
      setSelected(null);
      onNavigate("session");
    } catch (err: any) {
      setError(err.response?.data?.message || "Check-in failed");
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="pt-2">
        <h1 style={{ fontSize: "20px", fontWeight: 600, letterSpacing: "-0.02em" }}>Seat Map</h1>
        <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>Central Library — Live availability</p>
      </div>

      {error && (
        <div className="rounded-lg p-3" style={{ background: "#A32D2D10", border: "1px solid #A32D2D30" }}>
          <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>
        </div>
      )}

      {loading ? (
        <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center", padding: "40px 0" }}>Loading desks...</p>
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-3 gap-2">
            {([["available", "#0F6E56", totalCounts.available], ["occupied", "#A32D2D", totalCounts.occupied], ["away", "#D4860B", totalCounts.away]] as const).map(([status, color, count]) => (
              <div key={status} className="rounded-lg p-2.5 text-center" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "20px", fontWeight: 600, color, lineHeight: 1 }}>{count}</p>
                <p style={{ fontSize: "10px", color: "var(--muted-foreground)", textTransform: "capitalize", marginTop: "3px" }}>{status}</p>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-3">
            {(Object.entries(seatColors) as [SeatStatus, typeof seatColors[SeatStatus]][])
              .filter(([k]) => k !== "abandoned")
              .map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm" style={{ background: v.border }} />
                <span style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{v.label}</span>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {allZones.map(z => (
              <button key={z} onClick={() => setFilterZone(z)}
                className="shrink-0 px-3 py-1.5 rounded-full transition-colors"
                style={{
                  background: filterZone === z ? "var(--primary)" : "var(--card)",
                  color: filterZone === z ? "white" : "var(--muted-foreground)",
                  border: `1px solid ${filterZone === z ? "var(--primary)" : "var(--border)"}`,
                  fontSize: "12px", fontWeight: filterZone === z ? 500 : 400,
                }}>
                {z}
              </button>
            ))}
            <button onClick={() => setFilterStatus(filterStatus === "all" ? "available" : "all")}
              className="shrink-0 px-3 py-1.5 rounded-full transition-colors"
              style={{
                background: filterStatus === "available" ? "#0F6E56" : "var(--card)",
                color: filterStatus === "available" ? "white" : "var(--muted-foreground)",
                border: `1px solid ${filterStatus === "available" ? "#0F6E56" : "var(--border)"}`,
                fontSize: "12px",
              }}>
              Available only
            </button>
          </div>

          {/* Zone grids */}
          {visibleZones.map(zone => (
            <div key={zone.name}>
              <p style={{ fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--muted-foreground)", marginBottom: "8px" }}>
                {zone.name}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {zone.seats
                  .filter(s => filterStatus === "all" || s.status === "available")
                  .map(seat => {
                    const cfg = seatColors[seat.status];
                    const disabled = seat.status === "occupied" || seat.status === "away" || seat.status === "abandoned";
                    return (
                      <button
                        key={seat.id}
                        onClick={() => setSelected(seat)}
                        disabled={disabled}
                        className="rounded-lg p-3 text-left transition-all"
                        style={{
                          background: selected?.id === seat.id ? cfg.border + "30" : cfg.bg,
                          border: `2px solid ${disabled ? cfg.border + "60" : cfg.border}`,
                          opacity: disabled ? 0.7 : 1,
                          outline: selected?.id === seat.id ? `2px solid ${cfg.border}` : "none",
                          outlineOffset: "2px",
                        }}>
                        <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 600, color: cfg.text }}>{seat.id}</p>
                        {seat.student && <p style={{ fontSize: "10px", color: "var(--foreground)", marginTop: "2px" }}>{seat.student}</p>}
                        {seat.duration && <p style={{ fontSize: "9px", color: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}>{seat.duration}</p>}
                        {seat.status === "available" && <p style={{ fontSize: "10px", color: "#0F6E56", marginTop: "2px" }}>Free</p>}
                        {seat.status === "mine" && <p style={{ fontSize: "10px", color: "#185FA5", marginTop: "2px" }}>You</p>}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </>
      )}

      {/* Bottom sheet on seat select */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end" style={{ background: "rgba(0,0,0,0.4)" }} onClick={() => setSelected(null)}>
          <div className="w-full rounded-t-2xl p-5" style={{ background: "var(--card)" }} onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 rounded-full mx-auto mb-5" style={{ background: "var(--border)" }} />
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: "18px", fontWeight: 700 }}>{selected.id}</p>
                  <span className="px-2 py-0.5 rounded-full" style={{
                    background: seatColors[selected.status].border + "20",
                    color: seatColors[selected.status].border,
                    fontSize: "11px", fontWeight: 500,
                  }}>
                    {seatColors[selected.status].label}
                  </span>
                </div>
                <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>{selected.wing}</p>
              </div>
              <button onClick={() => setSelected(null)}><X size={18} style={{ color: "var(--muted-foreground)" }} /></button>
            </div>

            {error && <p style={{ fontSize: "12px", color: "#A32D2D", marginBottom: "10px" }}>{error}</p>}

            {selected.status === "mine" && (
              <div className="flex flex-col gap-2.5 mb-4">
                <InfoRow icon={<Clock size={13} />} label="Duration" value={selected.duration || "—"} />
                <InfoRow icon={<CheckCircle size={13} />} label="This is your desk" value="Manage in Active Session" />
              </div>
            )}

            {selected.status === "available" && !hasSession && (
              <button onClick={handleBook} disabled={checkingIn}
                className="w-full py-3 rounded-xl mt-2 transition-opacity hover:opacity-90"
                style={{ background: "var(--primary)", color: "white", fontSize: "14px", fontWeight: 500, opacity: checkingIn ? 0.7 : 1 }}>
                {checkingIn ? "Checking in..." : "Book this Desk"}
              </button>
            )}
            {selected.status === "available" && hasSession && (
              <p className="text-center py-3" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
                You already have an active session at desk {myDeskId}.
              </p>
            )}
            {selected.status === "mine" && (
              <div className="flex gap-2">
                <button onClick={() => onNavigate("session")}
                  className="flex-1 py-3 rounded-xl transition-opacity hover:opacity-90"
                  style={{ background: "var(--primary)", color: "white", fontSize: "13px", fontWeight: 500 }}>
                  View Session
                </button>
                <button onClick={() => onNavigate("away")}
                  className="flex-1 py-3 rounded-xl"
                  style={{ background: "#D4860B20", color: "#D4860B", fontSize: "13px", fontWeight: 500 }}>
                  Go Away
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg" style={{ background: "var(--muted)" }}>
      <span style={{ color: "var(--muted-foreground)" }}>{icon}</span>
      <div>
        <p style={{ fontSize: "10px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
        <p style={{ fontSize: "13px", fontWeight: 500 }}>{value}</p>
      </div>
    </div>
  );
}
