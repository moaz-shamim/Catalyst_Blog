/* eslint-env node */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { loadServerEnv } from "./appwriteClient.js";

const SESSION_COOKIE_NAME = "catalyst_session";
const OAUTH_STATE_COOKIE_NAME = "catalyst_oauth_state";
const SECRET_FILE_PATH = path.resolve(
  process.cwd(),
  "server",
  "data",
  ".session-secret"
);

let cachedSigningSecret = null;

function getSigningSecret() {
  if (cachedSigningSecret) return cachedSigningSecret;
  const env = loadServerEnv();
  if (env.AUTH_SESSION_SECRET) {
    cachedSigningSecret = env.AUTH_SESSION_SECRET;
    return cachedSigningSecret;
  }

  try {
    if (fs.existsSync(SECRET_FILE_PATH)) {
      const existing = fs.readFileSync(SECRET_FILE_PATH, "utf8").trim();
      if (existing.length >= 32) {
        cachedSigningSecret = existing;
        return cachedSigningSecret;
      }
    }
    const dir = path.dirname(SECRET_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const generated = crypto.randomBytes(48).toString("base64url");
    fs.writeFileSync(SECRET_FILE_PATH, generated, { mode: 0o600 });
    cachedSigningSecret = generated;
    return cachedSigningSecret;
  } catch {
    cachedSigningSecret = crypto.randomBytes(48).toString("base64url");
    return cachedSigningSecret;
  }
}

export function getGoogleOAuthConfig(req) {
  const env = loadServerEnv();
  const clientId = env.GOOGLE_CLIENT_ID || "";
  const clientSecret = env.GOOGLE_CLIENT_SECRET || "";
  const appwriteGoogleEnabled =
    String(env.VITE_APPWRITE_GOOGLE_OAUTH || "").toLowerCase() === "true";

  const origin = getRequestOrigin(req);
  const redirectUri =
    env.GOOGLE_REDIRECT_URI || `${origin}/api/auth/google/callback`;

  return {
    serverConfigured: Boolean(clientId && clientSecret),
    appwriteGoogleEnabled,
    clientId,
    clientSecret,
    redirectUri,
  };
}

export function getRequestOrigin(req) {
  const protoHeader = req.headers?.["x-forwarded-proto"];
  const proto =
    typeof protoHeader === "string" && protoHeader
      ? protoHeader.split(",")[0].trim()
      : req.socket?.encrypted
      ? "https"
      : "http";
  const host =
    req.headers?.["x-forwarded-host"] ||
    req.headers?.host ||
    "localhost:5173";
  return `${proto}://${host}`;
}

function isSecureRequest(req) {
  const protoHeader = req.headers?.["x-forwarded-proto"];
  if (typeof protoHeader === "string") {
    return protoHeader.split(",")[0].trim() === "https";
  }
  return Boolean(req.socket?.encrypted);
}

export function parseCookies(req) {
  const header = req.headers?.cookie || "";
  const cookies = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

function signPayload(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifySignedPayload(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export function appendSetCookie(res, cookieStr) {
  const existing = res.getHeader("Set-Cookie");
  if (!existing) {
    res.setHeader("Set-Cookie", [cookieStr]);
  } else if (Array.isArray(existing)) {
    res.setHeader("Set-Cookie", [...existing, cookieStr]);
  } else {
    res.setHeader("Set-Cookie", [existing, cookieStr]);
  }
}

function serializeCookie(name, value, { maxAge, httpOnly = true, secure = false, sameSite = "Lax" } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/", `SameSite=${sameSite}`];
  if (httpOnly) parts.push("HttpOnly");
  if (secure) parts.push("Secure");
  if (typeof maxAge === "number") parts.push(`Max-Age=${maxAge}`);
  return parts.join("; ");
}

export function setSessionCookie(req, res, rawSessionToken) {
  const signed = signPayload({ t: rawSessionToken });
  appendSetCookie(
    res,
    serializeCookie(SESSION_COOKIE_NAME, signed, {
      maxAge: 7 * 24 * 60 * 60,
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: "Lax",
    })
  );
}

export function clearSessionCookie(req, res) {
  appendSetCookie(
    res,
    serializeCookie(SESSION_COOKIE_NAME, "", {
      maxAge: 0,
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: "Lax",
    })
  );
}

export function extractSessionTokenFromCookie(req) {
  const cookies = parseCookies(req);
  const raw = cookies[SESSION_COOKIE_NAME];
  if (!raw) return null;
  const parsed = verifySignedPayload(raw);
  return parsed?.t || null;
}

export function createOAuthStateCookie(req, res, redirectTo = "/") {
  const state = crypto.randomBytes(24).toString("base64url");
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  const safeRedirect =
    typeof redirectTo === "string" && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
      ? redirectTo
      : "/";

  const signed = signPayload({
    state,
    codeVerifier,
    redirectTo: safeRedirect,
    exp: Date.now() + 10 * 60 * 1000,
  });

  appendSetCookie(
    res,
    serializeCookie(OAUTH_STATE_COOKIE_NAME, signed, {
      maxAge: 600,
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: "Lax",
    })
  );

  return { state, codeChallenge };
}

export function consumeOAuthStateCookie(req, res) {
  const cookies = parseCookies(req);
  const raw = cookies[OAUTH_STATE_COOKIE_NAME];

  appendSetCookie(
    res,
    serializeCookie(OAUTH_STATE_COOKIE_NAME, "", {
      maxAge: 0,
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: "Lax",
    })
  );

  const parsed = verifySignedPayload(raw);
  if (!parsed || !parsed.exp || parsed.exp < Date.now()) {
    return null;
  }
  return parsed;
}

export function buildGoogleAuthorizationUrl({ clientId, redirectUri, state, codeChallenge }) {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    access_type: "online",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCodeForProfile({
  code,
  codeVerifier,
  clientId,
  clientSecret,
  redirectUri,
}) {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: codeVerifier,
    }).toString(),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(
      tokenData.error_description ||
        tokenData.error ||
        "Failed to exchange Google authorization code."
    );
  }

  const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const profile = await profileRes.json().catch(() => ({}));
  if (!profileRes.ok || !profile.sub || !profile.email) {
    throw new Error("Failed to retrieve verified Google profile.");
  }

  return {
    sub: profile.sub,
    email: profile.email,
    emailVerified: Boolean(profile.email_verified),
    name: profile.name || profile.given_name || profile.email.split("@")[0],
    picture: profile.picture || null,
  };
}
