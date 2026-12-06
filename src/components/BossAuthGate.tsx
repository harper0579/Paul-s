import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import { useBossAuth } from "../context/BossAuthContext";

export function BossAuthGate({ children }: { children: ReactNode }) {
  const { status, refreshStatus, setupPassword, login } = useBossAuth();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (status === "unlocked") {
    return <>{children}</>;
  }

  async function handleSetupSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (password.length < 6) {
      setErrorMsg("Choose a password that is at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await setupPassword(password, confirmPassword);
      if (!res.ok) {
        setErrorMsg(res.error || "Could not set password.");
        return;
      }
      setPassword("");
      setConfirmPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (!password) {
      setErrorMsg("Enter your password to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await login(password);
      if (!res.ok) {
        setErrorMsg(res.error || "Incorrect password.");
        return;
      }
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="py-14 lg:py-20 bg-gradient-to-b from-[#EFF5FB] via-[#E4EFFA] to-[#D5E6F5] min-h-[82vh] flex items-center">
      <div className="max-w-md w-full mx-auto px-4">
        <div className="rounded-3xl border border-[#C3D6EA] bg-white shadow-xl overflow-hidden">
          <div className="bg-[#081A33] text-white px-6 py-6 sm:px-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0E8FE8]/20 text-[#45BCFF] font-display text-xs font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-4 h-4 text-[#45BCFF]" />
              Private Area
            </div>
            <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
              {status === "setup"
                ? "Set Boss's Quarters Password"
                : status === "unavailable"
                  ? "Boss's Quarters Unavailable"
                  : "Boss's Quarters"}
            </h1>
            <p className="mt-1.5 text-sm text-[#C3D6EA]">
              {status === "setup"
                ? "Create your private password to lock homeowner leads, Gmail desk, and Facebook publishing tools."
                : status === "unavailable"
                  ? "Sign-in could not connect to the backend server right now."
                  : "Enter your password to view homeowner quote requests and business tools."}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {status === "loading" && (
              <div className="py-6 text-center text-sm font-medium text-[#47617F]">
                Checking access...
              </div>
            )}

            {status === "unavailable" && (
              <div className="space-y-4">
                <p className="text-sm text-[#2A3D57] leading-relaxed">
                  Boss&apos;s Quarters protects homeowner quote leads and requires the site&apos;s
                  server to verify your password.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => refreshStatus()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-11 rounded-full bg-[#081A33] hover:bg-[#0B6CB8] text-white font-display text-sm font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Try Again
                  </button>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-11 rounded-full border border-[#C3D6EA] text-sm font-semibold text-[#081A33] hover:bg-[#EFF5FB]"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Home
                  </Link>
                </div>
              </div>
            )}

            {status === "setup" && (
              <form onSubmit={handleSetupSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="bossSetupPass" className="block text-sm font-bold text-[#081A33] mb-1.5">
                    Create password
                  </label>
                  <div className="relative">
                    <input
                      id="bossSetupPass"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMsg("");
                      }}
                      placeholder="At least 6 characters"
                      className="w-full min-h-11 rounded-xl bg-[#f1f6fa] border border-[#94a3b8] px-4 py-2.5 pr-11 text-sm text-[#081A33] focus:outline-none focus:border-[#0B6CB8] focus:ring-1 focus:ring-[#0B6CB8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#47617F] hover:text-[#081A33] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="bossSetupConfirm" className="block text-sm font-bold text-[#081A33] mb-1.5">
                    Confirm password
                  </label>
                  <input
                    id="bossSetupConfirm"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setErrorMsg("");
                    }}
                    placeholder="Re-enter password"
                    className="w-full min-h-11 rounded-xl bg-[#f1f6fa] border border-[#94a3b8] px-4 py-2.5 text-sm text-[#081A33] focus:outline-none focus:border-[#0B6CB8] focus:ring-1 focus:ring-[#0B6CB8]"
                  />
                </div>

                {errorMsg && (
                  <p className="text-sm font-bold text-[#B91C1C]" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-1 flex flex-col gap-2.5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-11 rounded-full bg-[#0E8FE8] hover:bg-[#0B6CB8] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-4 h-4" />
                    {submitting ? "Saving..." : "Save Password & Enter"}
                  </button>
                  <Link
                    to="/"
                    className="text-center text-xs font-semibold text-[#47617F] hover:text-[#081A33] py-1"
                  >
                    Return to public site
                  </Link>
                </div>
              </form>
            )}

            {status === "locked" && (
              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div>
                  <label htmlFor="bossLoginPass" className="block text-sm font-bold text-[#081A33] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="bossLoginPass"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      autoFocus
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMsg("");
                      }}
                      placeholder="Enter Boss's Quarters password"
                      className="w-full min-h-11 rounded-xl bg-[#f1f6fa] border border-[#94a3b8] px-4 py-2.5 pr-11 text-sm text-[#081A33] focus:outline-none focus:border-[#0B6CB8] focus:ring-1 focus:ring-[#0B6CB8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#47617F] hover:text-[#081A33] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-sm font-bold text-[#B91C1C]" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-1 flex flex-col gap-2.5">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-11 rounded-full bg-[#081A33] hover:bg-[#0B6CB8] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                  >
                    <Lock className="w-4 h-4 text-[#45BCFF]" />
                    {submitting ? "Unlocking..." : "Unlock Boss's Quarters"}
                  </button>
                  <Link
                    to="/"
                    className="text-center text-xs font-semibold text-[#47617F] hover:text-[#081A33] py-1"
                  >
                    Return to public site
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default BossAuthGate;
