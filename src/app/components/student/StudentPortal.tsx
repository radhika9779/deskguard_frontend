import { useState, useEffect, useCallback } from "react";
import { Home, Map, QrCode, History, User } from "lucide-react";
import { LoginPage } from "./LoginPage";
import { StudentDashboard } from "./StudentDashboard";
import { SeatMap } from "./SeatMap";
import { QRCheckin } from "./QRCheckin";
import { ActiveSession } from "./ActiveSession";
import { AwayMode } from "./AwayMode";
import { BookingHistory } from "./BookingHistory";
import { StudentProfile } from "./StudentProfile";
import { Notifications } from "./Notifications";
import { getMySession, SessionData } from "../../../api";

type StudentScreen = "dashboard" | "map" | "qr" | "session" | "away" | "history" | "profile" | "notifications";

const navItems: { id: StudentScreen; icon: React.ReactNode; label: string }[] = [
  { id: "dashboard", icon: <Home size={20} />, label: "Home" },
  { id: "map",       icon: <Map size={20} />, label: "Map" },
  { id: "qr",        icon: <QrCode size={20} />, label: "Check In" },
  { id: "history",   icon: <History size={20} />, label: "History" },
  { id: "profile",   icon: <User size={20} />, label: "Profile" },
];

const hiddenNavScreens: StudentScreen[] = ["away", "session", "notifications"];

export interface MySession {
  deskId: string;
  deskLabel?: string;
  wing?: string;
  checkinTime: string;
  awayStart: string | null;
  awayUsedSeconds: number;
  status: "active" | "away";
}

export function StudentPortal() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [screen, setScreen] = useState<StudentScreen>("dashboard");
  const [session, setSession] = useState<MySession | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  // Restore login from localStorage
  useEffect(() => {
    const stored = localStorage.getItem("dg_user");
    const token = localStorage.getItem("dg_token");
    if (stored && token) {
      const u = JSON.parse(stored);
      if (u.role === "student") {
        setStudentName(u.name);
        setRollNo(u.rollNo);
        setLoggedIn(true);
      }
    } else {
      setLoadingSession(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await getMySession();
      const data: SessionData | null = res.data;
      if (!data) {
        setSession(null);
      } else {
        const desk = typeof data.desk === "object" ? data.desk : null;
        setSession({
          deskId: data.deskId,
          deskLabel: desk?.label,
          wing: desk?.wing,
          checkinTime: data.checkinTime,
          awayStart: data.awayStart || null,
          awayUsedSeconds: data.awayUsedSeconds,
          status: data.status === "away" ? "away" : "active",
        });
      }
    } catch {
      setSession(null);
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    refreshSession();
    const interval = setInterval(refreshSession, 15000);
    return () => clearInterval(interval);
  }, [loggedIn, refreshSession]);

  const handleLogout = () => {
    localStorage.removeItem("dg_token");
    localStorage.removeItem("dg_user");
    setLoggedIn(false);
    setSession(null);
    setScreen("dashboard");
  };

  if (!loggedIn) {
    return (
      <LoginPage
        onLogin={(name, roll) => {
          setStudentName(name);
          setRollNo(roll);
          setLoggedIn(true);
        }}
      />
    );
  }

  const sessionActive = !!session;
  const awayMode = session?.status === "away";
  const showNav = !hiddenNavScreens.includes(screen);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--background)", fontFamily: "var(--font-sans)" }}>
      {/* Mobile shell — centered phone view */}
      <div className="flex-1 flex justify-center" style={{ background: "#D3D1C7" }}>
        <div
          className="relative flex flex-col"
          style={{
            width: "100%",
            maxWidth: "430px",
            minHeight: "100vh",
            background: "var(--background)",
            boxShadow: "0 0 60px rgba(0,0,0,0.15)",
          }}
        >
          {/* Scrollable content area */}
          <div
            className="flex-1 overflow-y-auto"
            style={{
              paddingBottom: showNav ? "80px" : "0",
              scrollbarWidth: "none",
            }}
          >
            {screen === "dashboard" && (
              <StudentDashboard
                studentName={studentName}
                rollNo={rollNo}
                session={session}
                loading={loadingSession}
                onNavigate={setScreen}
              />
            )}
            {screen === "map" && (
              <SeatMap hasSession={sessionActive} myDeskId={session?.deskId} onNavigate={setScreen} onCheckedIn={refreshSession} />
            )}
            {screen === "qr" && (
              <QRCheckin
                rollNo={rollNo}
                hasSession={sessionActive}
                onCheckinSuccess={refreshSession}
                onNavigate={setScreen}
              />
            )}
            {screen === "session" && session && (
              <ActiveSession
                session={session}
                onNavigate={setScreen}
                onUpdate={refreshSession}
              />
            )}
            {screen === "away" && session && (
              <AwayMode session={session} onNavigate={setScreen} onUpdate={refreshSession} />
            )}
            {screen === "history" && <BookingHistory />}
            {screen === "profile" && (
              <StudentProfile
                studentName={studentName}
                rollNo={rollNo}
                onLogout={handleLogout}
                onNavigate={setScreen}
              />
            )}
            {screen === "notifications" && <Notifications session={session} onNavigate={setScreen} />}
          </div>

          {/* Bottom navigation */}
          {showNav && (
            <div
              className="fixed bottom-0 left-1/2 -translate-x-1/2 flex items-center justify-around px-2 py-1"
              style={{
                width: "100%",
                maxWidth: "430px",
                background: "var(--card)",
                borderTop: "1px solid var(--border)",
                zIndex: 40,
                boxShadow: "0 -4px 20px rgba(0,0,0,0.06)",
              }}
            >
              {navItems.map(item => {
                const isActive = screen === item.id ||
                  (item.id === "dashboard" && (screen === "session" || screen === "away")) ||
                  (item.id === "profile" && screen === "notifications");
                return (
                  <button
                    key={item.id}
                    onClick={() => setScreen(item.id)}
                    className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-xl relative transition-all"
                    style={{ minWidth: "56px" }}
                  >
                    <span style={{ color: isActive ? "var(--primary)" : "var(--muted-foreground)", transition: "color 0.15s" }}>
                      {item.icon}
                    </span>
                    <span style={{ fontSize: "9px", color: isActive ? "var(--primary)" : "var(--muted-foreground)", fontWeight: isActive ? 500 : 400 }}>
                      {item.label}
                    </span>
                    {isActive && (
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full" style={{ background: "var(--primary)" }} />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Session indicator bar */}
          {sessionActive && session && !["session", "away", "qr"].includes(screen) && (
            <button
              onClick={() => setScreen(awayMode ? "away" : "session")}
              className="fixed flex items-center justify-between gap-3 px-4 py-2 rounded-full shadow-lg transition-all hover:scale-[1.02]"
              style={{
                bottom: showNav ? "90px" : "20px",
                left: "50%",
                transform: "translateX(-50%)",
                maxWidth: "340px",
                width: "calc(100% - 60px)",
                background: awayMode ? "#D4860B" : "var(--primary)",
                zIndex: 39,
              }}
            >
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span style={{ color: "white", fontSize: "12px", fontWeight: 500 }}>
                  {session.deskId} · {awayMode ? "Away Mode" : "Active Session"}
                </span>
              </div>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "rgba(255,255,255,0.8)" }}>
                {awayMode ? "Tap to return" : "View"}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
