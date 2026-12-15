import conf from "../environment_export/config.js";
import { Client, Account, ID } from "appwrite";

export class AuthService {
  client = new Client();
  account;
  jwtToken = null;
  jwtExpiresAt = 0;
  jwtPromise = null;

  constructor() {
    this.client
      .setEndpoint(conf.appwriteURL)
      .setProject(conf.appwriteProjectId);
    this.account = new Account(this.client);
  }

  async createAccount({ email, password, name }) {
    const userAccount = await this.account.create(
      ID.unique(),
      email,
      password,
      name
    );
    if (userAccount) {
      return this.login({ email, password });
    }
    return userAccount;
  }

  async login({ email, password }) {
    this.clearJWT();
    return await this.account.createEmailSession(email, password);
  }

  async getAuthProviders() {
    try {
      const res = await fetch("/api/auth/providers", {
        credentials: "include",
      });
      if (!res.ok) return { google: { configured: false, mode: null } };
      return await res.json();
    } catch {
      return { google: { configured: false, mode: null } };
    }
  }

  async loginWithGoogle(redirectTo = "/") {
    const providers = await this.getAuthProviders();
    const mode = providers?.google?.mode;

    if (mode === "server") {
      const target = `/api/auth/google/start?redirect=${encodeURIComponent(
        redirectTo
      )}`;
      window.location.assign(target);
      return;
    }

    if (mode === "appwrite") {
      const origin = window.location.origin;
      const successUrl = `${origin}/auth/callback?provider=google&next=${encodeURIComponent(
        redirectTo
      )}`;
      const failureUrl = `${origin}/login?auth_error=oauth_failed`;
      this.account.createOAuth2Session("google", successUrl, failureUrl);
      return;
    }

    throw new Error(
      "Google Sign-In is not configured on this server yet. Please configure Google OAuth credentials in your server environment or enable Google OAuth in Appwrite Console."
    );
  }

  async syncAppwriteUserToBackend() {
    try {
      const token = await this.getJWT();
      if (!token) return null;
      const res = await fetch("/api/auth/sync", {
        method: "POST",
        credentials: "include",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.user || null;
    } catch {
      return null;
    }
  }

  async getCurrentUser() {
    try {
      const appwriteUser = await this.account.get();
      if (appwriteUser) {
        const synced = await this.syncAppwriteUserToBackend();
        return synced
          ? {
              ...appwriteUser,
              avatarUrl: synced.avatarUrl || null,
              role: synced.role || "author",
              authProvider: synced.authProvider || "email",
              providers: synced.providers || [],
            }
          : appwriteUser;
      }
    } catch {
      // No active Appwrite session; check backend OAuth session cookie below.
    }

    try {
      const res = await fetch("/api/auth/session", {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.authenticated && data.user) {
          return data.user;
        }
      }
    } catch (error) {
      console.log("AuthService :: getCurrentUser :: session error", error);
    }

    return null;
  }

  async logout() {
    this.clearJWT();

    await Promise.allSettled([
      this.account.deleteSessions("current").catch(() => {}),
      fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      }).catch(() => {}),
    ]);
  }

  clearJWT() {
    this.jwtToken = null;
    this.jwtExpiresAt = 0;
    this.jwtPromise = null;
  }

  async getJWT({ forceRefresh = false } = {}) {
    if (!forceRefresh && this.jwtToken && Date.now() < this.jwtExpiresAt) {
      return this.jwtToken;
    }

    if (this.jwtPromise && !forceRefresh) {
      return this.jwtPromise;
    }

    this.jwtPromise = this.account
      .createJWT()
      .then((res) => {
        const token = res?.jwt || null;
        if (token) {
          this.jwtToken = token;
          this.jwtExpiresAt = Date.now() + 12 * 60 * 1000;
        }
        return token;
      })
      .catch(() => {
        this.clearJWT();
        return null;
      })
      .finally(() => {
        this.jwtPromise = null;
      });

    return this.jwtPromise;
  }
}

const authService = new AuthService();

export default authService;
