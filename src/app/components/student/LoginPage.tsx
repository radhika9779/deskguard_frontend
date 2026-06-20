import { useState } from "react";
import { Shield, Eye, EyeOff, ArrowRight, BookOpen } from "lucide-react";
import { login, register } from "../../../api";

type Mode = "login" | "register";

interface Props {
  onLogin: (name: string, roll: string) => void;
}

export function LoginPage({ onLogin }: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [roll, setRoll] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === "login") {
      if (!email.trim() || !password.trim()) {
        setError("Please enter your email and password.");
        return;
      }
    } else {
      if (!name.trim() || !roll.trim() || !email.trim() || !password.trim()) {
        setError("Please fill all fields.");
        return;
      }
    }

    setError("");
    setLoading(true);

    try {
      const res = mode === "login"
        ? await login({ email, password })
        : await register({ name, rollNo: roll, email, password, role: "student" });

      const { token, user } = res.data;

      if (user.role !== "student") {
        setError("This login is for students. Use the Librarian Dashboard instead.");
        setLoading(false);
        return;
      }

      localStorage.setItem("dg_token", token);
      localStorage.setItem("dg_user", JSON.stringify(user));
      onLogin(user.name, user.rollNo);
    } catch (err: any) {
      setError(err.response?.data?.message || "Something went wrong. Is the backend running?");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: "var(--background)", fontFamily: "var(--font-sans)" }}>
      {/* Left panel — branding, desktop only */}
      <div className="hidden lg:flex flex-col justify-between w-[420px] shrink-0 p-10" style={{ background: "#185FA5" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded flex items-center justify-center bg-white/20">
            <Shield size={16} color="white" />
          </div>
          <span style={{ color: "white", fontWeight: 600, fontSize: "16px", letterSpacing: "-0.01em" }}>DeskGuard</span>
        </div>
        <div>
          <BookOpen size={48} color="rgba(255,255,255,0.3)" strokeWidth={1} className="mb-6" />
          <p style={{ color: "white", fontSize: "28px", fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.02em" }}>
            Reserve your seat.<br />Own your time.
          </p>
          <p style={{ color: "rgba(255,255,255,0.65)", fontSize: "14px", marginTop: "16px", lineHeight: 1.6 }}>
            Anti-hoarding seat booking for the Central Library. Fair access for every student.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {["Book a desk in seconds", "Get notified before expiry", "Manage sessions on the go"].map(t => (
            <div key={t} className="flex items-center gap-2.5">
              <div className="w-1.5 h-1.5 rounded-full bg-white/50 shrink-0" />
              <span style={{ color: "rgba(255,255,255,0.8)", fontSize: "13px" }}>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Mobile logo */}
        <div className="flex items-center gap-2 mb-10 lg:hidden">
          <div className="w-8 h-8 rounded flex items-center justify-center" style={{ background: "var(--primary)" }}>
            <Shield size={15} color="white" />
          </div>
          <span style={{ fontWeight: 600, fontSize: "16px", letterSpacing: "-0.01em" }}>DeskGuard</span>
        </div>

        <div className="w-full max-w-sm">
          <h1 className="mb-1" style={{ fontSize: "22px", fontWeight: 600, letterSpacing: "-0.02em" }}>
            {mode === "login" ? "Welcome back" : "Create account"}
          </h1>
          <p className="mb-7" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
            {mode === "login" ? "Sign in to access your library sessions." : "Register with your college credentials."}
          </p>

          {/* Tab toggle */}
          <div className="flex mb-6 rounded overflow-hidden" style={{ border: "1px solid var(--border)" }}>
            {(["login", "register"] as Mode[]).map(m => (
              <button key={m} type="button" onClick={() => { setMode(m); setError(""); }}
                className="flex-1 py-2.5 capitalize transition-colors"
                style={{
                  background: mode === m ? "var(--primary)" : "var(--card)",
                  color: mode === m ? "white" : "var(--muted-foreground)",
                  fontSize: "13px", fontWeight: mode === m ? 500 : 400,
                }}>
                {m === "login" ? "Sign In" : "Register"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="flex flex-col gap-4">
            {mode === "register" && (
              <Field label="Full Name" type="text" value={name} onChange={setName} placeholder="Arjun Mehra" />
            )}
            {mode === "register" && (
              <Field label="Roll Number" type="text" value={roll} onChange={setRoll} placeholder="CS2021047" mono />
            )}
            <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="arjun@college.edu" />

            <div>
              <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--foreground)", display: "block", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded px-3 py-2.5 pr-10"
                  style={{ background: "var(--input-background)", border: "1px solid var(--border)", fontSize: "13px", color: "var(--foreground)", outline: "none" }}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--muted-foreground)" }}>
                  {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {error && (
              <p style={{ fontSize: "12px", color: "var(--destructive)", background: "#FCEBEB", padding: "8px 12px", borderRadius: "6px" }}>
                {error}
              </p>
            )}

            <button type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded mt-1 transition-opacity hover:opacity-90"
              style={{ background: "var(--primary)", color: "white", fontSize: "14px", fontWeight: 500, opacity: loading ? 0.7 : 1 }}>
              {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
              {!loading && <ArrowRight size={15} />}
            </button>
          </form>

          <p className="text-center mt-5" style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>
            {mode === "login" ? "New student? " : "Already registered? "}
            <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
              style={{ color: "var(--primary)", fontWeight: 500 }}>
              {mode === "login" ? "Register here" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, type, value, onChange, placeholder, mono }: {
  label: string; type: string; value: string;
  onChange: (v: string) => void; placeholder: string; mono?: boolean;
}) {
  return (
    <div>
      <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--foreground)", display: "block", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded px-3 py-2.5"
        style={{
          background: "var(--input-background)",
          border: "1px solid var(--border)",
          fontSize: "13px",
          fontFamily: mono ? "var(--font-mono)" : "var(--font-sans)",
          color: "var(--foreground)",
          outline: "none",
        }}
      />
    </div>
  );
}
