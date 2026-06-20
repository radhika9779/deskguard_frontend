import { Map, AlertTriangle, ClipboardList, User, Settings, LogOut, Shield } from "lucide-react";
import { AdminUser } from "./AdminLoginPage";

type Screen = "livemap" | "abandoned" | "sessions" | "students" | "settings";

interface SidebarProps {
  active: Screen;
  onNavigate: (screen: Screen) => void;
  adminUser: AdminUser;
  onLogout: () => void;
}

const navItems: { id: Screen; icon: React.ReactNode; label: string }[] = [
  { id: "livemap",   icon: <Map size={16} />,           label: "Live Map" },
  { id: "abandoned", icon: <AlertTriangle size={16} />, label: "Abandoned Desks" },
  { id: "sessions",  icon: <ClipboardList size={16} />, label: "All Sessions" },
  { id: "students",  icon: <User size={16} />,          label: "Students" },
  { id: "settings",  icon: <Settings size={16} />,      label: "Settings" },
];

export function Sidebar({ active, onNavigate, adminUser, onLogout }: SidebarProps) {
  return (
    <aside
      className="flex flex-col h-screen w-[220px] shrink-0 border-r"
      style={{ background: "var(--sidebar)", borderColor: "var(--sidebar-border)" }}
    >
      {/* Logo */}
      <div className="px-5 py-5 border-b" style={{ borderColor: "var(--sidebar-border)" }}>
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded flex items-center justify-center"
            style={{ background: "var(--primary)" }}
          >
            <Shield size={14} color="white" />
          </div>
          <span style={{ fontFamily: "var(--font-sans)", fontWeight: 600, fontSize: "15px", color: "var(--foreground)", letterSpacing: "-0.01em" }}>
            DeskGuard
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5">
        {navItems.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-left transition-colors"
              style={{
                background: isActive ? "var(--primary)" : "transparent",
                color: isActive ? "var(--primary-foreground)" : "var(--sidebar-foreground)",
                fontSize: "13px",
                fontWeight: isActive ? 500 : 400,
              }}
              onMouseEnter={(e) => {
                if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = "var(--sidebar-accent)";
              }}
              onMouseLeave={(e) => {
                if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = "transparent";
              }}
            >
              {item.icon}
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Footer — logged-in admin */}
      <div className="px-3 py-4 border-t" style={{ borderColor: "var(--sidebar-border)" }}>
        <div className="px-3 py-2 mb-1">
          <p style={{ fontSize: "12px", fontWeight: 500, color: "var(--foreground)" }}>{adminUser.name}</p>
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{adminUser.role}</p>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded transition-colors"
          style={{ color: "var(--muted-foreground)", fontSize: "13px" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--destructive)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted-foreground)")}
        >
          <LogOut size={14} />
          Logout
        </button>
      </div>
    </aside>
  );
}
