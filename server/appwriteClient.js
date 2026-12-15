/* eslint-env node */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { Account, Client, Databases, Query } from "appwrite";

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return {};
  const raw = fs.readFileSync(envPath, "utf8");
  const parsed = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    parsed[key] = val;
  }
  return parsed;
}

const fileEnv = loadDotEnv();

export function loadServerEnv() {
  return { ...fileEnv, ...process.env };
}

function getAppwriteConfig() {
  const env = loadServerEnv();
  return {
    url: env.VITE_APPWRITE_URL || "",
    projectId: env.VITE_APPWRITE_PROJECT_ID || "",
    databaseId: env.VITE_APPWRITE_DATABASE_ID || "",
    collectionId: env.VITE_APPWRITE_COLLECTION_ID || "",
    apiKey: env.APPWRITE_API_KEY || "",
  };
}

function createAppwriteClient(jwt = null) {
  const cfg = getAppwriteConfig();
  const client = new Client().setEndpoint(cfg.url).setProject(cfg.projectId);
  if (jwt) {
    client.setJWT(jwt);
  }
  return { client, cfg };
}

const jwtCache = new Map();
const JWT_CACHE_TTL_MS = 30 * 1000;

export function extractBearerToken(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || "";
  if (typeof authHeader !== "string") return null;
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

/**
 * Verifies an Appwrite JWT by querying Appwrite Account.get().
 * Returns the verified user object or null if invalid/missing.
 */
export async function verifyAppwriteUser(jwt) {
  if (!jwt) return null;

  const cacheKey = crypto.createHash("sha256").update(jwt).digest("hex");
  const cached = jwtCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.user;
  }

  try {
    const { client } = createAppwriteClient(jwt);
    const account = new Account(client);
    const user = await account.get();
    if (user && user.$id) {
      jwtCache.set(cacheKey, {
        user,
        expiresAt: Date.now() + JWT_CACHE_TTL_MS,
      });
      return user;
    }
    return null;
  } catch {
    jwtCache.delete(cacheKey);
    return null;
  }
}

/**
 * Fetches a single post document from Appwrite.
 */
export async function getAppwritePost(postId, jwt = null) {
  if (!postId) return null;
  const { client, cfg } = createAppwriteClient(jwt);
  const databases = new Databases(client);

  try {
    return await databases.getDocument(cfg.databaseId, cfg.collectionId, postId);
  } catch (error) {
    if (error?.code === 404) return null;
    // Fallback without JWT if public read succeeds while JWT expired/not needed
    if (jwt) {
      try {
        const publicClient = createAppwriteClient(null);
        return await new Databases(publicClient.client).getDocument(
          cfg.databaseId,
          cfg.collectionId,
          postId
        );
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Fetches all post documents from Appwrite with pagination (avoids 25-item cap).
 */
export async function listAllAppwritePosts(jwt = null) {
  const { client, cfg } = createAppwriteClient(jwt);
  const databases = new Databases(client);
  const allDocs = [];
  const pageSize = 100;
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const response = await databases.listDocuments(
      cfg.databaseId,
      cfg.collectionId,
      [Query.limit(pageSize), Query.offset(offset)]
    );
    const batch = response?.documents || [];
    allDocs.push(...batch);

    if (batch.length < pageSize || allDocs.length >= (response?.total || 0)) {
      hasMore = false;
    } else {
      offset += pageSize;
    }
  }

  return allDocs;
}

/**
 * Optional Appwrite Server Users API sync when APPWRITE_API_KEY is configured.
 * Matches an existing Appwrite user by verified email or creates one so IDs align.
 */
export async function ensureAppwriteUserId({ email, name }) {
  const cfg = getAppwriteConfig();
  if (!cfg.apiKey || !cfg.url || !cfg.projectId || !email) {
    return null;
  }

  const headers = {
    "Content-Type": "application/json",
    "X-Appwrite-Project": cfg.projectId,
    "X-Appwrite-Key": cfg.apiKey,
  };

  try {
    const searchUrl = `${cfg.url}/users?search=${encodeURIComponent(email)}`;
    const listRes = await fetch(searchUrl, { headers });
    if (listRes.ok) {
      const listData = await listRes.json();
      const matched = (listData.users || []).find(
        (u) => String(u.email || "").toLowerCase() === email.toLowerCase()
      );
      if (matched?.$id) {
        return matched.$id;
      }
    }

    const createRes = await fetch(`${cfg.url}/users`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        userId: "unique()",
        email,
        name: name || email.split("@")[0],
      }),
    });
    if (createRes.ok) {
      const created = await createRes.json();
      return created?.$id || null;
    }
  } catch {
    // Non-fatal fallback to SQLite user ID
  }
  return null;
}
