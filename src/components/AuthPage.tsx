import { FormEvent, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  Loader2,
  Lock,
  LogIn,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { AuthUser } from "../types/flood";
import { loginWithPassword, registerUser } from "../services/authClient";
import { FloodBackdrop } from "./FloodBackdrop";

interface AuthPageProps {
  onLoginSuccess: (user: AuthUser, message: string) => void;
  storageAvailable: boolean;
  initialNotice?: string | null;
}

export function AuthPage({
  onLoginSuccess,
  storageAvailable,
  initialNotice,
}: AuthPageProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    initialNotice ?? null
  );

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedUsername = username.trim();

    if (!trimmedUsername) {
      setErrorMessage("Please enter a username.");
      return;
    }

    if (!password) {
      setErrorMessage("Please enter a password.");
      return;
    }

    if (mode === "register") {
      if (trimmedUsername.length < 3 || trimmedUsername.length > 32) {
        setErrorMessage("Username must be between 3 and 32 characters.");
        return;
      }
      if (!/^[a-zA-Z0-9_.-]+$/.test(trimmedUsername)) {
        setErrorMessage(
          "Username may only contain letters, numbers, underscores (_), hyphens (-), and dots (.)."
        );
        return;
      }
      if (password.length < 6) {
        setErrorMessage("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Password and Confirm Password do not match.");
        return;
      }

      setIsSubmitting(true);
      try {
        const result = await registerUser(
          trimmedUsername,
          password,
          confirmPassword
        );
        if (!result.ok) {
          setErrorMessage(result.error);
          return;
        }

        setMode("login");
        setUsername(result.user.username);
        setPassword("");
        setConfirmPassword("");
        setSuccessMessage(
          `${result.message} Enter your password to access the dashboard.`
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await loginWithPassword(trimmedUsername, password);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      setPassword("");
      setSuccessMessage(result.message);
      onLoginSuccess(result.user, result.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-10 text-slate-100 overflow-x-hidden">
      <FloodBackdrop showWaves showRain />

      <div className="relative z-10 w-full max-w-md animate-fade-up">
        {/* Project Logo & Title */}
        <div className="text-center mb-6">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-400 text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.38)] mb-3.5">
            <Droplets className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            UrbanFlood AI
          </p>
          <h1 className="mt-1.5 text-xl sm:text-2xl font-bold text-white font-display tracking-tight text-balance">
            AI-Assisted Urban Flood Management &amp; Emergency Response Platform
          </h1>
        </div>

        {/* Glassmorphism Auth Card */}
        <section
          aria-labelledby="auth-card-heading"
          data-cursor-interactive="true"
          className="glass-panel rounded-2xl p-6 sm:p-8 shadow-[0_20px_60px_rgba(2,10,28,0.65)]"
        >
          <div className="flex items-start justify-between gap-3 mb-6">
            <div>
              <h2
                id="auth-card-heading"
                className="text-xl font-bold text-white font-display"
              >
                {mode === "login" ? "Sign In" : "Create Account"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {mode === "login"
                  ? "Enter your username and password to open the flood dashboard."
                  : "Register a unique username and password for secure access."}
              </p>
            </div>
            <div className="h-9 w-9 shrink-0 rounded-xl bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center text-cyan-300">
              {mode === "login" ? (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <UserPlus className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
          </div>

          {!storageAvailable && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-amber-400/40 bg-amber-950/50 p-3.5 text-xs text-amber-100 flex items-start gap-2.5"
            >
              <AlertCircle
                className="h-4 w-4 text-amber-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Authentication backend storage is currently unavailable on this
                host. Account creation and sign-in require an active backend
                database or Node server store.
              </span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-400/40 bg-red-950/60 p-3.5 text-sm text-red-100 flex items-start gap-2.5"
            >
              <AlertCircle
                className="h-4 w-4 text-red-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-950/55 p-3.5 text-sm text-emerald-100 flex items-start gap-2.5"
            >
              <CheckCircle2
                className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{successMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="auth-username"
                className="block text-sm font-medium text-slate-200 mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  maxLength={32}
                  disabled={isSubmitting}
                  className="w-full min-h-[44px] rounded-xl border border-cyan-400/20 bg-slate-950/70 pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-60"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-slate-200 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "login"
                      ? "Enter your password"
                      : "Minimum 6 characters"
                  }
                  maxLength={128}
                  disabled={isSubmitting}
                  className="w-full min-h-[44px] rounded-xl border border-cyan-400/20 bg-slate-950/70 pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-60"
                  required
                />
              </div>
            </div>

            {mode === "register" && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-sm font-medium text-slate-200 mb-1.5"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock
                    className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    maxLength={128}
                    disabled={isSubmitting}
                    className="w-full min-h-[44px] rounded-xl border border-cyan-400/20 bg-slate-950/70 pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-60"
                    required
                  />
                </div>
              </div>
            )}

            <div className="pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] hover:shadow-[0_0_32px_rgba(34,211,238,0.48)] hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>
                      {mode === "login"
                        ? "Logging in..."
                        : "Creating Account..."}
                    </span>
                  </>
                ) : mode === "login" ? (
                  <>
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Login</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Create Account</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-5 pt-4 border-t border-cyan-400/15 text-center">
            {mode === "login" ? (
              <p className="text-xs sm:text-sm text-slate-400">
                New to UrbanFlood AI?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className="font-semibold text-cyan-300 hover:text-cyan-200 underline-offset-4 hover:underline"
                >
                  Create Account
                </button>
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-slate-400">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="font-semibold text-cyan-300 hover:text-cyan-200 underline-offset-4 hover:underline"
                >
                  Back to Login
                </button>
              </p>
            )}
          </div>
        </section>

        <p className="mt-5 text-center text-xs text-slate-400">
          Secure server-side authentication · Dashboard access requires sign-in
        </p>
      </div>
    </div>
  );
}
