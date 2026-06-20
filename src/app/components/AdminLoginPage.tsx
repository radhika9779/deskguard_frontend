import { useState } from "react";
import { Shield, Eye, EyeOff, ArrowRight } from "lucide-react";
import { login } from "../../api";

export interface AdminUser {
  name: string;
  role: string;
  username: string;
}

interface Props {
  onLogin: (user: AdminUser) => void;
}

export function AdminLoginPage({ onLogin }: Props) {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter email and password.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await login({ email, password });
      const { token, user } = res.data;

      if (user.role !== "librarian") {
        setError("Access denied. This login is for librarians only.");
        setLoading(false);
        return;
      }

      localStorage.setItem("dg_admin_token", token);
      localStorage.setItem("dg_admin_user", JSON.stringify(user));
      onLogin({ name: user.name, role: "Librarian", username: user.email });
    } catch (err: any) {
      setError(err.response?.data?.message || "Cannot reach server. Make sure backend is running.");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ background: "var(--background)", fontFamily: "var(--font-sans)" }}
    >
      {/* Left panel — branding */}
      <div
        className="hidden lg:flex flex-col justify-between w-[420px] shrink-0 p-10"
        style={{ background: "#0C447C" }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded flex items-center justify-center bg-white/20">
            <Shield size={16} color="white" />
          </div>
          <span style={{ color: "white", fontWeight: 600, fontSize: "16px", letterSpacing: "-0.01em" }}>
            DeskGuard
          </span>
        </div>

        <div>
          <Shield size={48} color="rgba(255,255,255,0.25)" strokeWidth={1} className="mb-6" />
          <p style={{ color: "white", fontSize: "26px", fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.02em" }}>
            Librarian<br />Control Centre
          </p>
          <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "14px", marginTop: "16px", lineHeight: 1.6 }}>
            Monitor all desks in real time, free abandoned seats, and manage library operations.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {[
            "Live floor map with instant status",
            "Auto-sweep abandoned desks",
            "Full session history & audit log",
          ].map((t) => (
            <div key={t} className="flex items-center gap-2.5">
              <div className="w-1.5 h-1.5 rounded-full bg-white/40 shrink-0" />
              <span style={{ color: "rgba(255,255,255,0.75)", fontSize: "13px" }}>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Mobile logo */}
        <div className="flex items-center gap-2 mb-10 lg:hidden">
          <div className="w-8 h-8 rounded flex items-center justify-center" style={{ background: "#0C447C" }}>
            <Shield size={15} color="white" />
          </div>
          <span style={{ fontWeight: 600, fontSize: "16px" }}>DeskGuard — Admin</span>
        </div>

        <div className="w-full max-w-sm">
          {/* Role badge */}
          <div className="flex items-center gap-2 mb-6">
            <span
              className="px-3 py-1 rounded-full"
              style={{ background: "#E6F1FB", color: "#0C447C", fontSize: "11px", fontWeight: 500 }}
            >
              Librarian Access
            </span>
          </div>

          <h1 className="mb-1" style={{ fontSize: "22px", fontWeight: 600, letterSpacing: "-0.02em" }}>
            Admin Sign In
          </h1>
          <p className="mb-7" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
            Sign in with your librarian credentials to access the dashboard.
          </p>

          <form onSubmit={submit} className="flex flex-col gap-4">
            {/* Email */}
            <div>
              <label style={{ fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="librarian@college.edu"
                className="w-full rounded px-3 py-2.5"
                style={{ background: "var(--input-background)", border: "1px solid var(--border)", fontSize: "13px", color: "var(--foreground)", outline: "none" }}
              />
            </div>

            {/* Password */}
            <div>
              <label style={{ fontSize: "12px", fontWeight: 500, display: "block", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded px-3 py-2.5 pr-10"
                  style={{ background: "var(--input-background)", border: "1px solid var(--border)", fontSize: "13px", color: "var(--foreground)", outline: "none" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {error && (
              <p style={{ fontSize: "12px", color: "var(--destructive)", background: "#FCEBEB", padding: "8px 12px", borderRadius: "6px" }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded mt-1 transition-opacity hover:opacity-90"
              style={{ background: "#0C447C", color: "white", fontSize: "14px", fontWeight: 500, opacity: loading ? 0.7 : 1 }}
            >
              {loading ? "Signing in..." : "Sign In to Dashboard"}
              {!loading && <ArrowRight size={15} />}
            </button>
          </form>

          <p className="text-center mt-6" style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>
            Librarian accounts are created by registering with role "librarian" via the API.
          </p>
        </div>
      </div>
    </div>
  );
}
