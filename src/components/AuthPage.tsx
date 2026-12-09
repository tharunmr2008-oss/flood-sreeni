import { FormEvent, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  User,
} from "lucide-react";
import { AuthUser } from "../types/flood";
import { FloodBackdrop } from "./FloodBackdrop";

interface AuthPageProps {
  onLoginSuccess: (user: AuthUser) => void;
  initialNotice?: string | null;
}

export function AuthPage({ onLoginSuccess, initialNotice }: AuthPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(
    initialNotice ?? null
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setNoticeMessage(null);

    const trimmedUsername = username.trim();
    const hasPassword = password.trim().length > 0;

    if (!trimmedUsername && !hasPassword) {
      setErrorMessage("Please enter both a username and password.");
      return;
    }

    if (!trimmedUsername) {
      setErrorMessage("Please enter a username.");
      return;
    }

    if (!hasPassword) {
      setErrorMessage("Please enter a password.");
      return;
    }

    // Frontend demonstration access only: never store or transmit the password
    setPassword("");
    onLoginSuccess({
      id: "demo-operator",
      username: trimmedUsername,
    });
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-8 sm:py-12 text-slate-100 overflow-x-hidden">
      <FloodBackdrop showWaves showRain />

      <div className="relative z-10 w-full max-w-md animate-fade-up">
        {/* Project Logo & Title */}
        <div className="text-center mb-7">
          <div className="relative inline-flex items-center justify-center mb-4">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-2xl bg-cyan-400/25 blur-xl scale-110 pointer-events-none"
            />
            <div className="relative inline-flex h-15 w-15 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 via-cyan-400 to-teal-300 text-slate-950 shadow-[0_0_32px_rgba(34,211,238,0.42)] transition-transform duration-300 hover:scale-105">
              <Droplets className="h-8 w-8 stroke-[2.2]" aria-hidden="true" />
            </div>
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
            UrbanFlood AI
          </p>
          <h1 className="mt-2 text-xl sm:text-2xl font-bold text-white font-display tracking-tight text-balance leading-snug">
            AI-Assisted Urban Flood Management &amp; Emergency Response Platform
          </h1>
        </div>

        {/* Glassmorphism Demo Login Card */}
        <section
          aria-labelledby="demo-login-heading"
          data-cursor-interactive="true"
          className="glass-panel rounded-2xl p-6 sm:p-8 shadow-[0_24px_64px_rgba(2,10,28,0.72)] transition-all duration-300"
        >
          <div className="mb-6">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="demo-login-heading"
                className="text-xl sm:text-2xl font-bold text-white font-display tracking-tight"
              >
                Welcome Back
              </h2>
              <span className="text-xs font-medium text-cyan-300/85 tracking-wide whitespace-nowrap">
                Demo Login
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5 leading-relaxed">
              Enter any username and password to preview the flood intelligence
              dashboard.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-400/40 bg-red-950/60 p-3.5 text-sm text-red-100 flex items-start gap-2.5 animate-fade-up"
            >
              <AlertCircle
                className="h-4 w-4 text-red-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {noticeMessage && !errorMessage && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-cyan-400/35 bg-cyan-950/45 p-3.5 text-sm text-cyan-100 flex items-start gap-2.5 animate-fade-up"
            >
              <CheckCircle2
                className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{noticeMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="demo-username"
                className="block text-sm font-medium text-slate-200 mb-1.5"
              >
                Username
              </label>
              <div className="relative group">
                <User
                  className="h-4 w-4 text-slate-400 group-focus-within:text-cyan-300 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="demo-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Enter any username"
                  maxLength={48}
                  className="w-full min-h-[46px] rounded-xl border border-cyan-400/20 bg-slate-950/65 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 transition-all duration-200 hover:border-cyan-400/40 focus:border-cyan-400 focus:bg-slate-950/85 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="demo-password"
                className="block text-sm font-medium text-slate-200 mb-1.5"
              >
                Password
              </label>
              <div className="relative group">
                <Lock
                  className="h-4 w-4 text-slate-400 group-focus-within:text-cyan-300 transition-colors duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="demo-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Enter any password"
                  maxLength={128}
                  className="w-full min-h-[46px] rounded-xl border border-cyan-400/20 bg-slate-950/65 pl-10 pr-12 py-2.5 text-sm text-white placeholder:text-slate-500 transition-all duration-200 hover:border-cyan-400/40 focus:border-cyan-400 focus:bg-slate-950/85 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-cyan-400 to-teal-300 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] hover:shadow-[0_0_34px_rgba(34,211,238,0.5)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Login</span>
              </button>
            </div>
          </form>
        </section>

        <p className="mt-5 text-center text-xs text-slate-400">
          Demo Login · Frontend preview only · Passwords are not stored
        </p>
      </div>
    </div>
  );
}
