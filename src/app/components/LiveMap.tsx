import { useState, useEffect, useCallback } from "react";
import { X, UserCheck, Bell, ArrowRight } from "lucide-react";
import { getAllDesksAdmin, freeDesk as apiFreeDesk, Desk } from "../../api";

type DeskStatus = "free" | "occupied" | "abandoned" | "away";

interface DeskData {
  id: string;
  status: DeskStatus;
  student?: string;
  rollNo?: string;
  checkIn?: string;
  duration?: string;
  awayUsed?: number;
  awayLimit?: number;
  zone: string;
}

const statusColor: Record<DeskStatus, string> = {
  free: "#0F6E56",
  occupied: "#185FA5",
  abandoned: "#A32D2D",
  away: "#D4860B",
};

const statusLabel: Record<DeskStatus, string> = {
  free: "Free",
  occupied: "Occupied",
  abandoned: "Abandoned",
  away: "Away",
};

interface TooltipData { desk: DeskData; x: number; y: number }

function fmtDuration(ms: number) {
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function mapDesk(d: Desk): DeskData {
  const cs = d.currentSession && typeof d.currentSession === "object" ? d.currentSession : null;
  const studentName = cs?.student && typeof cs.student === "object" ? (cs.student as any).name : undefined;
  const rollNo = cs?.student && typeof cs.student === "object" ? (cs.student as any).rollNo : undefined;
  const checkinDate = cs?.checkinTime ? new Date(cs.checkinTime) : null;

  let awayUsed: number | undefined;
  if (cs && d.status === "away" && cs.awayStart) {
    awayUsed = Math.floor((cs.awayUsedSeconds + (Date.now() - new Date(cs.awayStart).getTime()) / 1000) / 60);
  } else if (cs) {
    awayUsed = Math.floor(cs.awayUsedSeconds / 60);
  }

  return {
    id: d.deskId,
    status: d.status,
    student: studentName,
    rollNo,
    checkIn: checkinDate ? checkinDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : undefined,
    duration: checkinDate ? fmtDuration(Date.now() - checkinDate.getTime()) : undefined,
    awayUsed,
    awayLimit: 20,
    zone: d.wing,
  };
}

export function LiveMap() {
  const [desks, setDesks] = useState<DeskData[]>([]);
  const [selected, setSelected] = useState<DeskData | null>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [freeing, setFreeing] = useState(false);

  const fetchDesks = useCallback(async () => {
    try {
      const res = await getAllDesksAdmin();
      setDesks((res.data as Desk[]).map(mapDesk));
      setLastRefresh(new Date());
      setError("");
    } catch {
      setError("Could not load desks. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDesks();
    const interval = setInterval(fetchDesks, 30000);
    return () => clearInterval(interval);
  }, [fetchDesks]);

  // Keep selected desk panel in sync with latest poll
  useEffect(() => {
    if (selected) {
      const fresh = desks.find(d => d.id === selected.id);
      if (fresh) setSelected(fresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desks]);

  const stats = {
    total: desks.length,
    free: desks.filter(d => d.status === "free").length,
    occupied: desks.filter(d => d.status === "occupied" || d.status === "away").length,
    abandoned: desks.filter(d => d.status === "abandoned").length,
  };

  const handleFreeDesk = async (id: string) => {
    setFreeing(true);
    try {
      await apiFreeDesk(id, "Freed manually by librarian");
      await fetchDesks();
      setSelected(null);
    } catch {
      setError("Could not free desk");
    } finally {
      setFreeing(false);
    }
  };

  const zones = Array.from(new Set(desks.map(d => d.zone))).sort();

  return (
    <div className="flex-1 overflow-auto p-6" style={{ background: "var(--background)" }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ color: "var(--foreground)" }}>Live Map</h1>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}>
            Last refreshed: {lastRefresh.toLocaleTimeString()} · Auto-refreshes every 30s
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["free", "occupied", "away", "abandoned"] as DeskStatus[]).map(s => (
            <span key={s} className="flex items-center gap-1.5 px-2 py-1 rounded" style={{ background: "var(--card)", border: "1px solid var(--border)", fontSize: "12px" }}>
              <span className="w-2 h-2 rounded-full" style={{ background: statusColor[s] }} />
              {statusLabel[s]}
            </span>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded p-3 mb-4" style={{ background: "#A32D2D10", border: "1px solid #A32D2D30" }}>
          <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>
        </div>
      )}

      {loading ? (
        <p style={{ fontSize: "13px", color: "var(--muted-foreground)", textAlign: "center", padding: "60px 0" }}>Loading floor map...</p>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[
              { label: "Total Desks", value: stats.total, color: "var(--foreground)" },
              { label: "Free", value: stats.free, color: "#0F6E56" },
              { label: "Occupied", value: stats.occupied, color: "#185FA5" },
              { label: "Abandoned", value: stats.abandoned, color: "#A32D2D" },
            ].map(s => (
              <div key={s.label} className="rounded p-4" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
                <p style={{ fontSize: "11px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</p>
                <p style={{ fontSize: "28px", fontWeight: 600, color: s.color, fontFamily: "var(--font-mono)", lineHeight: 1.2, marginTop: "4px" }}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Floor Map */}
          <div className="rounded overflow-hidden" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
            <div className="px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
              <h2 style={{ fontSize: "13px", fontWeight: 500 }}>Floor Plan — Central Library</h2>
            </div>
            <div className="p-6 relative">
              <div className="flex gap-8">
                {zones.map(zone => (
                  <div key={zone} className="flex-1">
                    <div className="mb-3 flex items-center gap-2">
                      <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "var(--font-mono)" }}>
                        {zone} Wing
                      </span>
                      <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
                    </div>
                    <div className="flex flex-col gap-2">
                      {desks.filter(d => d.zone === zone).map(desk => (
                        <button
                          key={desk.id}
                          onClick={() => setSelected(desk)}
                          onMouseEnter={(e) => {
                            const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                            setTooltip({ desk, x: rect.right + 8, y: rect.top });
                          }}
                          onMouseLeave={() => setTooltip(null)}
                          className="w-full text-left rounded p-2.5 transition-all"
                          style={{
                            background: statusColor[desk.status] + "18",
                            border: `1.5px solid ${statusColor[desk.status]}`,
                            outline: selected?.id === desk.id ? `2px solid ${statusColor[desk.status]}` : "none",
                            outlineOffset: "2px",
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 500, color: statusColor[desk.status] }}>{desk.id}</span>
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor[desk.status] }} />
                          </div>
                          {desk.student && (
                            <>
                              <p style={{ fontSize: "11px", color: "var(--foreground)", marginTop: "2px", fontWeight: 500 }}>{desk.student}</p>
                              {desk.duration && (
                                <p style={{ fontSize: "10px", color: "var(--muted-foreground)", fontFamily: "var(--font-mono)" }}>{desk.duration}</p>
                              )}
                            </>
                          )}
                          {desk.status === "free" && (
                            <p style={{ fontSize: "11px", color: "#0F6E56" }}>Available</p>
                          )}
                          {desk.status === "abandoned" && !desk.student && (
                            <p style={{ fontSize: "11px", color: "#A32D2D" }}>Abandoned</p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 rounded p-3 shadow-lg pointer-events-none"
          style={{
            left: Math.min(tooltip.x, window.innerWidth - 220),
            top: tooltip.y,
            background: "var(--card)",
            border: "1px solid var(--border)",
            width: "200px",
            fontSize: "12px",
          }}
        >
          <p style={{ fontFamily: "var(--font-mono)", fontWeight: 500, color: statusColor[tooltip.desk.status] }}>{tooltip.desk.id}</p>
          {tooltip.desk.student && (
            <>
              <p style={{ color: "var(--foreground)", marginTop: "4px" }}>{tooltip.desk.student}</p>
              <p style={{ color: "var(--muted-foreground)" }}>{tooltip.desk.rollNo}</p>
              <p style={{ color: "var(--muted-foreground)", marginTop: "4px" }}>Check-in: {tooltip.desk.checkIn}</p>
              <p style={{ color: "var(--muted-foreground)" }}>Duration: {tooltip.desk.duration}</p>
              {tooltip.desk.awayUsed !== undefined && (
                <p style={{ color: "var(--muted-foreground)" }}>Away: {tooltip.desk.awayUsed}/{tooltip.desk.awayLimit} min</p>
              )}
            </>
          )}
          {tooltip.desk.status === "free" && <p style={{ color: "#0F6E56" }}>No active session</p>}
        </div>
      )}

      {/* Side Drawer */}
      {selected && (
        <div
          className="fixed right-0 top-0 h-full z-40 flex flex-col shadow-xl"
          style={{ width: "320px", background: "var(--card)", borderLeft: "1px solid var(--border)" }}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--border)" }}>
            <div className="flex items-center gap-2">
              <span style={{ fontFamily: "var(--font-mono)", fontWeight: 600, fontSize: "14px" }}>{selected.id}</span>
              <span
                className="px-2 py-0.5 rounded-full"
                style={{ background: statusColor[selected.status] + "20", color: statusColor[selected.status], fontSize: "11px", fontWeight: 500 }}
              >
                {statusLabel[selected.status]}
              </span>
            </div>
            <button onClick={() => setSelected(null)} style={{ color: "var(--muted-foreground)" }}>
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-auto px-5 py-4">
            {selected.student ? (
              <>
                <div className="mb-4">
                  <p style={{ fontSize: "11px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Student</p>
                  <p style={{ fontSize: "14px", fontWeight: 500, marginTop: "2px" }}>{selected.student}</p>
                  <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--muted-foreground)" }}>{selected.rollNo}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    { label: "Check-in", value: selected.checkIn },
                    { label: "Duration", value: selected.duration },
                  ].map(item => (
                    <div key={item.label} className="rounded p-3" style={{ background: "var(--muted)", border: "1px solid var(--border)" }}>
                      <p style={{ fontSize: "10px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{item.label}</p>
                      <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", fontWeight: 500, marginTop: "2px" }}>{item.value}</p>
                    </div>
                  ))}
                </div>

                {selected.awayUsed !== undefined && (
                  <div className="mb-4 rounded p-3" style={{ background: "var(--muted)", border: "1px solid var(--border)" }}>
                    <div className="flex items-center justify-between mb-2">
                      <p style={{ fontSize: "11px", color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.06em" }}>Away Time</p>
                      <p style={{ fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 500, color: selected.awayUsed > selected.awayLimit! ? "#A32D2D" : "var(--foreground)" }}>
                        {selected.awayUsed}/{selected.awayLimit} min
                      </p>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min((selected.awayUsed / selected.awayLimit!) * 100, 100)}%`,
                          background: selected.awayUsed > selected.awayLimit! ? "#A32D2D" : "#D4860B",
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-32 gap-2">
                <UserCheck size={24} color="var(--muted-foreground)" />
                <p style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>Desk is unoccupied</p>
              </div>
            )}
          </div>

          {(selected.student || selected.status === "abandoned") && (
            <div className="px-5 py-4 border-t flex flex-col gap-2" style={{ borderColor: "var(--border)" }}>
              <button
                onClick={() => handleFreeDesk(selected.id)}
                disabled={freeing}
                className="w-full py-2 rounded flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
                style={{ background: "var(--destructive)", color: "var(--destructive-foreground)", fontSize: "13px", fontWeight: 500, opacity: freeing ? 0.7 : 1 }}
              >
                {freeing ? "Freeing..." : "Free this Desk"} <ArrowRight size={14} />
              </button>
              <button
                className="w-full py-2 rounded flex items-center justify-center gap-2"
                style={{ background: "var(--muted)", color: "var(--foreground)", fontSize: "13px", fontWeight: 500, opacity: 0.6, cursor: "not-allowed" }}
                disabled
                title="Coming soon"
              >
                <Bell size={14} /> Send Alert
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
