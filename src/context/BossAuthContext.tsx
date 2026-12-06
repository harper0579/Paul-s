import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type BossAuthState = "loading" | "setup" | "locked" | "unlocked" | "unavailable";

interface BossAuthContextValue {
  status: BossAuthState;
  envConfigured: boolean;
  refreshStatus: () => Promise<void>;
  setupPassword: (password: string, confirmPassword: string) => Promise<{ ok: boolean; error?: string }>;
  login: (password: string) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  bossFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const BossAuthContext = createContext<BossAuthContextValue | null>(null);

export function BossAuthProvider({ children }: { children: ReactNode }) {
  // Keep the signed Bearer session token strictly in memory (never localStorage/sessionStorage).
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<BossAuthState>("loading");
  const [envConfigured, setEnvConfigured] = useState(false);

  const refreshStatus = useCallback(async () => {
    try {
      const headers = new Headers();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      const res = await fetch("/api/boss/auth/status", { headers });
      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || !contentType.includes("application/json")) {
        setStatus("unavailable");
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        setupRequired?: boolean;
        authenticated?: boolean;
        envConfigured?: boolean;
      };
      if (!data?.ok) {
        setStatus("unavailable");
        return;
      }
      setEnvConfigured(Boolean(data.envConfigured));
      if (data.authenticated) {
        setStatus("unlocked");
      } else {
        setToken(null);
        setStatus(data.setupRequired ? "setup" : "locked");
      }
    } catch {
      setStatus("unavailable");
    }
  }, [token]);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const setupPassword = useCallback(
    async (password: string, confirmPassword: string) => {
      try {
        const res = await fetch("/api/boss/auth/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password, confirmPassword }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          token?: string;
          error?: string;
        };
        if (res.ok && data?.ok && data.token) {
          setToken(data.token);
          setStatus("unlocked");
          return { ok: true };
        }
        return { ok: false, error: data?.error || "Could not save password." };
      } catch {
        return { ok: false, error: "Unable to reach the server right now." };
      }
    },
    []
  );

  const login = useCallback(async (password: string) => {
    try {
      const res = await fetch("/api/boss/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (res.ok && data?.ok && data.token) {
        setToken(data.token);
        setStatus("unlocked");
        return { ok: true };
      }
      if (res.status === 409) {
        setStatus("setup");
      }
      return { ok: false, error: data?.error || "Incorrect password." };
    } catch {
      return { ok: false, error: "Unable to reach the server right now." };
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string, confirmPassword: string) => {
      if (!token) {
        return { ok: false, error: "Please unlock Boss's Quarters first." };
      }
      try {
        const res = await fetch("/api/boss/auth/change-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          token?: string;
          error?: string;
        };
        if (res.status === 401 && !data?.error?.toLowerCase().includes("current")) {
          setToken(null);
          setStatus("locked");
        }
        if (res.ok && data?.ok && data.token) {
          setToken(data.token);
          return { ok: true };
        }
        return { ok: false, error: data?.error || "Could not update password." };
      } catch {
        return { ok: false, error: "Unable to reach the server right now." };
      }
    },
    [token]
  );

  const logout = useCallback(() => {
    setToken(null);
    setStatus("locked");
  }, []);

  const bossFetch = useCallback(
    async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      const res = await fetch(input, { ...init, headers });
      if (res.status === 401) {
        setToken(null);
        setStatus("locked");
      }
      return res;
    },
    [token]
  );

  const value = useMemo<BossAuthContextValue>(
    () => ({
      status,
      envConfigured,
      refreshStatus,
      setupPassword,
      login,
      changePassword,
      logout,
      bossFetch,
    }),
    [status, envConfigured, refreshStatus, setupPassword, login, changePassword, logout, bossFetch]
  );

  return <BossAuthContext.Provider value={value}>{children}</BossAuthContext.Provider>;
}

export function useBossAuth(): BossAuthContextValue {
  const ctx = useContext(BossAuthContext);
  if (!ctx) {
    throw new Error("useBossAuth must be used inside BossAuthProvider");
  }
  return ctx;
}
