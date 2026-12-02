import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { api, ApiError, clearTokens, loadTokens, publicApi, saveTokens, setAuthLostHandler } from "@/src/api";
import { queryClient } from "@/src/query-client";
import { sessionDevice } from "@/src/device";

export type PrivateProfileInfo = { age: number | null; role: string | null; body_type: string | null; into: string; kinks: string[] };
export type User = { profile_photo?: string | null; private_info?: PrivateProfileInfo; id: string; email: string; display_name: string; username?: string | null; bio?: string; profile_completed?: boolean; verified: boolean; totp_enabled: boolean; created_at: string };
type TokenOut = { access_token: string; refresh_token: string; user: User };

export type LoginResult = { ok: true; needsOnboarding?: boolean } | { ok: false; reason: "totp_required" | "invalid_totp" | "email_not_verified" | "error"; message: string };

type Ctx = {
  user: User | null;
  ready: boolean;
  login(email: string, password: string, totp?: string): Promise<LoginResult>;
  register(email: string, password: string, displayName: string, username?: string): Promise<void>;
  verifyEmail(email: string, code: string, keepCall?: boolean): Promise<void>;
  logout(all?: boolean): Promise<void>;
  setUser(u: User): void;
  refreshUser(): Promise<void>;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const refreshUser = useCallback(async () => {
    setUser(await api<User>("/auth/me"));
  }, []);

  useEffect(() => {
    setAuthLostHandler(() => { queryClient.clear(); setUser(null); });
    (async () => {
      try {
        if (await loadTokens()) await refreshUser();
      } catch {
        // offline or expired — stay signed out
      } finally {
        setReady(true);
      }
    })();
  }, [refreshUser]);

  const accept = async (out: TokenOut, keepCall = false) => {
    await saveTokens(out.access_token, out.refresh_token);
    if (!keepCall) queryClient.clear();
    setUser(out.user);
  };

  const value = useMemo<Ctx>(
    () => ({
      user,
      ready,
      async login(email, password, totp) {
        try {
          const out = await publicApi<TokenOut>("/auth/login", {
            body: { email: email.trim(), password, totp_code: totp || undefined, device: sessionDevice() },
          });
          await accept(out);
          return { ok: true, needsOnboarding: out.user.profile_completed === false };
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Sign in failed";
          if (msg === "totp_required") return { ok: false, reason: "totp_required", message: "Enter the 6-digit code from your authenticator app." };
          if (msg === "invalid_totp") return { ok: false, reason: "invalid_totp", message: "That authenticator code is not valid." };
          if (msg === "email_not_verified")
            return { ok: false, reason: "email_not_verified", message: "Verify your email first. We just sent a new code." };
          return { ok: false, reason: "error", message: msg };
        }
      },
      async register(email, password, displayName, username) {
        await publicApi("/auth/register", { body: { email: email.trim(), password, display_name: displayName.trim(), username: username?.trim() || undefined } });
      },
      async verifyEmail(email, code, keepCall = false) {
        await accept(await publicApi<TokenOut>("/auth/verify-email", { body: { email: email.trim(), code, device: sessionDevice() } }), keepCall && !user);
      },
      async logout(all = false) {
        try {
          await api(all ? "/auth/logout-all" : "/auth/logout", { body: {} });
        } catch (e) {
          if (!(e instanceof ApiError)) throw e;
        }
        await clearTokens();
        queryClient.clear();
        setUser(null);
      },
      setUser,
      refreshUser,
    }),
    [user, ready, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Ctx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}
