import { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { LiveMap } from "./components/LiveMap";
import { AbandonedDesks } from "./components/AbandonedDesks";
import { AllSessions } from "./components/AllSessions";
import { Students } from "./components/Students";
import { SettingsPanel } from "./components/SettingsPanel";
import { StudentPortal } from "./components/student/StudentPortal";
import { AdminLoginPage, AdminUser } from "./components/AdminLoginPage";
import "../styles/fonts.css";

type AdminScreen = "livemap" | "abandoned" | "sessions" | "students" | "settings";
type Portal = "admin" | "student";

export default function App() {
  const [portal, setPortal] = useState<Portal>("student");
  const [adminScreen, setAdminScreen] = useState<AdminScreen>("livemap");
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);

  // Restore admin session on reload
  useEffect(() => {
    const stored = localStorage.getItem("dg_admin_user");
    const token  = localStorage.getItem("dg_admin_token");
    if (stored && token) {
      const u = JSON.parse(stored);
      if (u.role === "librarian") {
        setAdminUser({ name: u.name, role: "Librarian", username: u.email });
      }
    }
  }, []);

  const handleAdminLogin = (user: AdminUser) => {
    setAdminUser(user);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("dg_admin_token");
    localStorage.removeItem("dg_admin_user");
    setAdminUser(null);
    // Switch back to student portal on logout so they don't see a blank admin area
    setPortal("student");
  };

  // When clicking Admin tab without being logged in, show login instead
  const handlePortalSwitch = (p: Portal) => {
    setPortal(p);
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ fontFamily: "var(--font-sans)" }}>
      {/* Portal toggle bar */}
      <div
        className="flex items-center justify-center gap-1 py-2 shrink-0"
        style={{ background: "#1A1A1A", zIndex: 50 }}
      >
        <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.4)", marginRight: "6px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          DeskGuard
        </span>
        {(["student", "admin"] as Portal[]).map(p => (
          <button
            key={p}
            onClick={() => handlePortalSwitch(p)}
            className="px-4 py-1 rounded-full capitalize transition-colors"
            style={{
              background: portal === p ? "#185FA5" : "transparent",
              color: portal === p ? "white" : "rgba(255,255,255,0.5)",
              fontSize: "11px",
              fontWeight: portal === p ? 500 : 400,
              border: portal === p ? "1px solid #185FA5" : "1px solid rgba(255,255,255,0.15)",
            }}
          >
            {p === "student" ? "Student Portal" : "Admin Dashboard"}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {portal === "student" ? (
          <div className="h-full overflow-auto" style={{ scrollbarWidth: "none" }}>
            <StudentPortal />
          </div>
        ) : adminUser ? (
          /* Admin is authenticated — show dashboard */
          <div className="flex h-full">
            <Sidebar
              active={adminScreen}
              onNavigate={setAdminScreen}
              adminUser={adminUser}
              onLogout={handleAdminLogout}
            />
            <main className="flex-1 overflow-hidden flex">
              {adminScreen === "livemap"   && <LiveMap />}
              {adminScreen === "abandoned" && <AbandonedDesks />}
              {adminScreen === "sessions"  && <AllSessions />}
              {adminScreen === "students"  && <Students />}
              {adminScreen === "settings"  && <SettingsPanel />}
            </main>
          </div>
        ) : (
          /* Admin not authenticated — show login */
          <div className="h-full overflow-auto" style={{ scrollbarWidth: "none" }}>
            <AdminLoginPage onLogin={handleAdminLogin} />
          </div>
        )}
      </div>
    </div>
  );
}
