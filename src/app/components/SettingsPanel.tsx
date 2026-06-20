import { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, Save, AlertCircle } from "lucide-react";
import { getWings, addWing, addDesk, removeWing, WingSummary } from "../../api";

interface Config {
  sessionLimit: number;
  awayLimit: number;
  promptAfter: number;
  sweepInterval: number;
  pushAlerts: boolean;
  emailAlerts: boolean;
}

export function SettingsPanel() {
  const [zones, setZones] = useState<WingSummary[]>([]);
  const [newZoneName, setNewZoneName] = useState("");
  const [newZoneDesks, setNewZoneDesks] = useState(4);
  const [addDeskWing, setAddDeskWing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [config, setConfig] = useState<Config>({
    sessionLimit: 120,
    awayLimit: 20,
    promptAfter: 90,
    sweepInterval: 1,
    pushAlerts: true,
    emailAlerts: false,
  });
  const [saved, setSaved] = useState(false);

  const fetchWings = useCallback(async () => {
    try {
      const res = await getWings();
      setZones(res.data);
      setError("");
    } catch {
      setError("Could not load wings. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchWings(); }, [fetchWings]);

  const handleAddWing = async () => {
    if (!newZoneName.trim()) return;
    setBusy(true);
    setError("");
    try {
      const wingCode = newZoneName.trim().toUpperCase().slice(0, 2);
      await addWing(wingCode, newZoneDesks);
      setNewZoneName("");
      setNewZoneDesks(4);
      await fetchWings();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not create wing");
    } finally {
      setBusy(false);
    }
  };

  const handleAddDesk = async (wing: string) => {
    setBusy(true);
    setError("");
    try {
      await addDesk(wing);
      await fetchWings();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not add desk");
    } finally {
      setBusy(false);
      setAddDeskWing(null);
    }
  };

  const handleRemoveWing = async (wing: string) => {
    setBusy(true);
    setError("");
    try {
      await removeWing(wing);
      await fetchWings();
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not remove wing — some desks may still be occupied");
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = () => {
    // Note: session/away/sweep limits are read from .env on the backend (AWAY_LIMIT_MINUTES etc).
    // This UI reflects intended config; wire to a /api/admin/config endpoint if you want it persisted.
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const totalDesks = zones.reduce((a, z) => a + z.count, 0);

  return (
    <div className="flex-1 overflow-auto p-6" style={{ background: "var(--background)" }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ color: "var(--foreground)" }}>Settings</h1>
          <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>Configure library zones, session rules, and notifications</p>
        </div>
        <button
          onClick={saveSettings}
          className="flex items-center gap-2 px-4 py-2 rounded transition-all"
          style={{ background: saved ? "#0F6E56" : "var(--primary)", color: "white", fontSize: "13px", fontWeight: 500 }}
        >
          <Save size={14} />
          {saved ? "Saved!" : "Save Settings"}
        </button>
      </div>

      {error && (
        <div className="rounded p-3 mb-4 flex items-center gap-2" style={{ background: "#A32D2D10", border: "1px solid #A32D2D30" }}>
          <AlertCircle size={14} style={{ color: "#A32D2D" }} />
          <p style={{ fontSize: "12px", color: "#A32D2D" }}>{error}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-5 max-w-4xl">
        {/* Zones — connected to backend */}
        <div className="col-span-2 rounded p-5" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <h2 className="mb-1" style={{ fontSize: "13px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted-foreground)" }}>
            Wings / Zones
          </h2>
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginBottom: "14px" }}>
            Changes here update the live floor map immediately — desks get real QR codes.
          </p>

          {loading ? (
            <p style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>Loading wings...</p>
          ) : (
            <div className="flex flex-col gap-2 mb-4">
              {zones.map(zone => (
                <div key={zone.wing} className="flex items-center gap-3 rounded p-3" style={{ background: "var(--muted)", border: "1px solid var(--border)" }}>
                  <span className="flex-1" style={{ fontSize: "13px", fontWeight: 500 }}>{zone.wing} Wing</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--muted-foreground)" }}>{zone.count} desks</span>
                  <button
                    onClick={() => handleAddDesk(zone.wing)}
                    disabled={busy}
                    className="flex items-center gap-1 px-2.5 py-1 rounded transition-opacity hover:opacity-80"
                    style={{ background: "var(--secondary)", color: "var(--primary)", fontSize: "11px", fontWeight: 500, opacity: busy ? 0.6 : 1 }}
                  >
                    <Plus size={12} /> Desk
                  </button>
                  <button
                    onClick={() => handleRemoveWing(zone.wing)}
                    disabled={busy}
                    style={{ color: "#A32D2D" }}
                    className="transition-opacity hover:opacity-70"
                    title="Remove wing (only if all desks are free)"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {zones.length === 0 && (
                <p style={{ fontSize: "12px", color: "var(--muted-foreground)", padding: "8px 0" }}>No wings yet — add one below.</p>
              )}
            </div>
          )}

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label style={{ fontSize: "11px", color: "var(--muted-foreground)", display: "block", marginBottom: "4px" }}>New wing code (e.g. B, C)</label>
              <input
                type="text"
                placeholder="B"
                value={newZoneName}
                maxLength={2}
                onChange={e => setNewZoneName(e.target.value)}
                className="w-full rounded px-3 py-2"
                style={{ background: "var(--input-background)", border: "1px solid var(--border)", fontSize: "13px", textTransform: "uppercase", color: "var(--foreground)", outline: "none" }}
              />
            </div>
            <div>
              <label style={{ fontSize: "11px", color: "var(--muted-foreground)", display: "block", marginBottom: "4px" }}>Desks</label>
              <input
                type="number"
                value={newZoneDesks}
                min={1}
                max={50}
                onChange={e => setNewZoneDesks(parseInt(e.target.value) || 1)}
                className="w-20 rounded px-3 py-2 text-center"
                style={{ background: "var(--input-background)", border: "1px solid var(--border)", fontSize: "13px", fontFamily: "var(--font-mono)", color: "var(--foreground)", outline: "none" }}
              />
            </div>
            <button
              onClick={handleAddWing}
              disabled={busy || !newZoneName.trim()}
              className="flex items-center gap-1.5 px-4 py-2 rounded transition-opacity hover:opacity-80"
              style={{ background: "var(--primary)", color: "white", fontSize: "13px", fontWeight: 500, opacity: (busy || !newZoneName.trim()) ? 0.6 : 1 }}
            >
              <Plus size={14} /> Add Wing
            </button>
          </div>
        </div>

        {/* Session Rules — informational, backed by .env on server */}
        <div className="rounded p-5" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <h2 className="mb-1" style={{ fontSize: "13px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted-foreground)" }}>
            Session Rules
          </h2>
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginBottom: "14px" }}>
            Set via backend .env — shown here for reference.
          </p>
          <div className="flex flex-col gap-4">
            <NumberField label="Session Limit" unit="minutes" value={config.sessionLimit} onChange={v => setConfig(p => ({ ...p, sessionLimit: v }))} hint="Default max session duration" />
            <NumberField label="Away Limit" unit="minutes" value={config.awayLimit} onChange={v => setConfig(p => ({ ...p, awayLimit: v }))} hint="Max away time before abandonment flag" />
            <NumberField label="Prompt Timer" unit="minutes" value={config.promptAfter} onChange={v => setConfig(p => ({ ...p, promptAfter: v }))} hint="Send 'Still here?' after X minutes" />
            <NumberField label="Sweep Interval" unit="minutes" value={config.sweepInterval} onChange={v => setConfig(p => ({ ...p, sweepInterval: v }))} hint="How often the system checks for violations" />
          </div>
        </div>

        {/* Notifications + Zone Summary */}
        <div className="rounded p-5" style={{ background: "var(--card)", border: "1px solid var(--border)" }}>
          <h2 className="mb-4" style={{ fontSize: "13px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted-foreground)" }}>
            Notifications
          </h2>
          <div className="flex flex-col gap-4">
            <ToggleField label="Push Alerts" description="Real-time browser notifications for abandoned desks" value={config.pushAlerts} onChange={v => setConfig(p => ({ ...p, pushAlerts: v }))} />
            <ToggleField label="Email Alerts" description="Send daily summary reports to librarian email" value={config.emailAlerts} onChange={v => setConfig(p => ({ ...p, emailAlerts: v }))} />
          </div>

          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--border)" }}>
            <h3 className="mb-3" style={{ fontSize: "12px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted-foreground)" }}>
              Zone Summary
            </h3>
            <div className="flex flex-col gap-1.5">
              {zones.map(zone => (
                <div key={zone.wing} className="flex items-center justify-between">
                  <span style={{ fontSize: "13px" }}>{zone.wing} Wing</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--muted-foreground)" }}>{zone.count} desks</span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 border-t mt-1" style={{ borderColor: "var(--border)" }}>
                <span style={{ fontSize: "13px", fontWeight: 500 }}>Total</span>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 600 }}>{totalDesks} desks</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NumberField({ label, unit, value, onChange, hint }: { label: string; unit: string; value: number; onChange: (v: number) => void; hint: string }) {
  return (
    <div>
      <label style={{ fontSize: "13px", fontWeight: 500, display: "block", marginBottom: "4px" }}>{label}</label>
      <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginBottom: "6px" }}>{hint}</p>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={value}
          onChange={e => onChange(parseInt(e.target.value) || 0)}
          className="w-20 rounded px-3 py-1.5 text-center"
          style={{ background: "var(--input-background)", border: "1px solid var(--border)", fontSize: "13px", fontFamily: "var(--font-mono)", fontWeight: 500, color: "var(--foreground)", outline: "none" }}
          min={1}
        />
        <span style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{unit}</span>
      </div>
    </div>
  );
}

function ToggleField({ label, description, value, onChange }: { label: string; description: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p style={{ fontSize: "13px", fontWeight: 500 }}>{label}</p>
        <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginTop: "2px" }}>{description}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className="shrink-0 w-10 h-5 rounded-full relative transition-colors"
        style={{ background: value ? "var(--primary)" : "var(--muted-foreground)" }}
      >
        <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform" style={{ transform: `translateX(${value ? "22px" : "2px"})` }} />
      </button>
    </div>
  );
}
