/* eslint-env node */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const DEFAULT_DB_PATH = path.resolve(
  process.cwd(),
  "server",
  "data",
  "engagement.db"
);

let dbInstance = null;

/**
 * Lazily opens and initializes the SQLite engagement database.
 */
export function getDb(dbPath = process.env.ENGAGEMENT_DB_PATH || DEFAULT_DB_PATH) {
  if (dbInstance) return dbInstance;

  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS post_likes (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(post_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON post_likes(post_id);
    CREATE INDEX IF NOT EXISTS idx_post_likes_created_at ON post_likes(created_at DESC);

    CREATE TABLE IF NOT EXISTS post_comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      user_email TEXT,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_post_comments_post_id ON post_comments(post_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_post_comments_created_at ON post_comments(created_at DESC);

    CREATE TABLE IF NOT EXISTS post_views (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      viewer_key TEXT NOT NULL,
      user_id TEXT,
      created_at TEXT NOT NULL,
      UNIQUE(post_id, viewer_key)
    );

    CREATE INDEX IF NOT EXISTS idx_post_views_post_id ON post_views(post_id);

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      avatar_url TEXT,
      role TEXT NOT NULL DEFAULT 'author',
      email_verified INTEGER NOT NULL DEFAULT 0,
      auth_provider TEXT NOT NULL DEFAULT 'email',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_users_email ON users(LOWER(email));

    CREATE TABLE IF NOT EXISTS oauth_accounts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_user_id TEXT NOT NULL,
      email TEXT NOT NULL,
      avatar_url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(provider, provider_user_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_oauth_accounts_user_id ON oauth_accounts(user_id);

    CREATE TABLE IF NOT EXISTS auth_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_auth_sessions_token_hash ON auth_sessions(token_hash);
  `);

  dbInstance = db;
  return dbInstance;
}

/**
 * Maps a raw SQLite comment row to API response shape.
 */
function formatComment(row) {
  if (!row) return null;
  return {
    id: row.id,
    postId: row.post_id,
    userId: row.user_id,
    userName: row.user_name,
    userEmail: row.user_email || null,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isEdited: row.updated_at !== row.created_at,
  };
}

export function getCommentsForPost(postId) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, post_id, user_id, user_name, user_email, content, created_at, updated_at
       FROM post_comments
       WHERE post_id = ?
       ORDER BY created_at DESC`
    )
    .all(postId);
  return rows.map(formatComment);
}

export function getCommentById(commentId) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, post_id, user_id, user_name, user_email, content, created_at, updated_at
       FROM post_comments
       WHERE id = ?`
    )
    .get(commentId);
  return formatComment(row);
}

export function getPostCounts(postId) {
  const db = getDb();
  const likesCount =
    db.prepare(`SELECT COUNT(*) AS count FROM post_likes WHERE post_id = ?`).get(postId)
      ?.count || 0;
  const commentsCount =
    db.prepare(`SELECT COUNT(*) AS count FROM post_comments WHERE post_id = ?`).get(postId)
      ?.count || 0;
  const viewsCount =
    db.prepare(`SELECT COUNT(*) AS count FROM post_views WHERE post_id = ?`).get(postId)
      ?.count || 0;

  return { likesCount, commentsCount, viewsCount };
}

export function getPostEngagement(postId, currentUserId = null) {
  const db = getDb();
  const counts = getPostCounts(postId);
  const comments = getCommentsForPost(postId);

  let likedByCurrentUser = false;
  if (currentUserId) {
    const existing = db
      .prepare(`SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?`)
      .get(postId, currentUserId);
    likedByCurrentUser = Boolean(existing);
  }

  return {
    postId,
    ...counts,
    likedByCurrentUser,
    comments,
  };
}

export function getEngagementSummaries(postIds = []) {
  if (!Array.isArray(postIds) || postIds.length === 0) return {};
  const uniqueIds = [...new Set(postIds.filter(Boolean))];
  if (uniqueIds.length === 0) return {};

  const db = getDb();
  const placeholders = uniqueIds.map(() => "?").join(", ");
  const summaries = Object.fromEntries(
    uniqueIds.map((id) => [
      id,
      { likesCount: 0, commentsCount: 0, viewsCount: 0, lastEngagedAt: null },
    ])
  );

  const likeRows = db
    .prepare(
      `SELECT post_id, COUNT(*) AS count, MAX(created_at) AS last_at
       FROM post_likes
       WHERE post_id IN (${placeholders})
       GROUP BY post_id`
    )
    .all(...uniqueIds);

  for (const row of likeRows) {
    summaries[row.post_id].likesCount = row.count;
    summaries[row.post_id].lastEngagedAt = pickLatest(
      summaries[row.post_id].lastEngagedAt,
      row.last_at
    );
  }

  const commentRows = db
    .prepare(
      `SELECT post_id, COUNT(*) AS count, MAX(created_at) AS last_at
       FROM post_comments
       WHERE post_id IN (${placeholders})
       GROUP BY post_id`
    )
    .all(...uniqueIds);

  for (const row of commentRows) {
    summaries[row.post_id].commentsCount = row.count;
    summaries[row.post_id].lastEngagedAt = pickLatest(
      summaries[row.post_id].lastEngagedAt,
      row.last_at
    );
  }

  const viewRows = db
    .prepare(
      `SELECT post_id, COUNT(*) AS count, MAX(created_at) AS last_at
       FROM post_views
       WHERE post_id IN (${placeholders})
       GROUP BY post_id`
    )
    .all(...uniqueIds);

  for (const row of viewRows) {
    summaries[row.post_id].viewsCount = row.count;
    summaries[row.post_id].lastEngagedAt = pickLatest(
      summaries[row.post_id].lastEngagedAt,
      row.last_at
    );
  }

  return summaries;
}

function pickLatest(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return new Date(b) > new Date(a) ? b : a;
}

export function toggleLike({ postId, userId, userName }) {
  const db = getDb();
  const now = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    const existing = db
      .prepare(`SELECT id FROM post_likes WHERE post_id = ? AND user_id = ?`)
      .get(postId, userId);

    let liked;
    if (existing) {
      db.prepare(`DELETE FROM post_likes WHERE id = ?`).run(existing.id);
      liked = false;
    } else {
      db.prepare(
        `INSERT INTO post_likes (id, post_id, user_id, user_name, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(crypto.randomUUID(), postId, userId, userName || "Reader", now);
      liked = true;
    }

    const likesCount =
      db.prepare(`SELECT COUNT(*) AS count FROM post_likes WHERE post_id = ?`).get(postId)
        ?.count || 0;

    db.exec("COMMIT");
    return { postId, liked, likesCount };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function recordView({ postId, viewerKey, userId = null }) {
  const db = getDb();
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT OR IGNORE INTO post_views (id, post_id, viewer_key, user_id, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(crypto.randomUUID(), postId, viewerKey, userId, now);

  const viewsCount =
    db.prepare(`SELECT COUNT(*) AS count FROM post_views WHERE post_id = ?`).get(postId)
      ?.count || 0;

  return {
    postId,
    viewsCount,
    recorded: result.changes > 0,
  };
}

export function createComment({ postId, userId, userName, userEmail = null, content }) {
  const db = getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO post_comments (id, post_id, user_id, user_name, user_email, content, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, postId, userId, userName || "Reader", userEmail, content, now, now);

  const comment = getCommentById(id);
  const { commentsCount } = getPostCounts(postId);
  return { comment, commentsCount };
}

export function updateComment({ commentId, content }) {
  const db = getDb();
  const now = new Date().toISOString();

  db.prepare(
    `UPDATE post_comments SET content = ?, updated_at = ? WHERE id = ?`
  ).run(content, now, commentId);

  return getCommentById(commentId);
}

export function deleteComment(commentId) {
  const db = getDb();
  const existing = getCommentById(commentId);
  if (!existing) return null;

  db.prepare(`DELETE FROM post_comments WHERE id = ?`).run(commentId);
  const { commentsCount } = getPostCounts(existing.postId);
  return { deleted: true, commentId, postId: existing.postId, commentsCount };
}

export function getRecentEngagementForPosts(postIds = [], { commentLimit = 15, activityLimit = 20 } = {}) {
  if (!Array.isArray(postIds) || postIds.length === 0) {
    return { recentComments: [], recentActivity: [] };
  }

  const uniqueIds = [...new Set(postIds.filter(Boolean))];
  if (uniqueIds.length === 0) {
    return { recentComments: [], recentActivity: [] };
  }

  const db = getDb();
  const placeholders = uniqueIds.map(() => "?").join(", ");

  const recentComments = db
    .prepare(
      `SELECT id, post_id, user_id, user_name, user_email, content, created_at, updated_at
       FROM post_comments
       WHERE post_id IN (${placeholders})
       ORDER BY created_at DESC
       LIMIT ?`
    )
    .all(...uniqueIds, commentLimit)
    .map(formatComment);

  const recentActivity = db
    .prepare(
      `SELECT id, post_id, actor_id, actor_name, type, preview, created_at
       FROM (
         SELECT id, post_id, user_id AS actor_id, user_name AS actor_name, 'like' AS type, NULL AS preview, created_at
         FROM post_likes
         WHERE post_id IN (${placeholders})
         UNION ALL
         SELECT id, post_id, user_id AS actor_id, user_name AS actor_name, 'comment' AS type, content AS preview, created_at
         FROM post_comments
         WHERE post_id IN (${placeholders})
       )
       ORDER BY created_at DESC
       LIMIT ?`
    )
    .all(...uniqueIds, ...uniqueIds, activityLimit)
    .map((row) => ({
      id: row.id,
      postId: row.post_id,
      actorId: row.actor_id,
      actorName: row.actor_name,
      type: row.type,
      preview: row.preview,
      createdAt: row.created_at,
    }));

  return { recentComments, recentActivity };
}

export function cleanupPostEngagement(postId) {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`DELETE FROM post_likes WHERE post_id = ?`).run(postId);
    db.prepare(`DELETE FROM post_comments WHERE post_id = ?`).run(postId);
    db.prepare(`DELETE FROM post_views WHERE post_id = ?`).run(postId);
    db.exec("COMMIT");
    return true;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function formatUser(row, providers = []) {
  if (!row) return null;
  return {
    $id: row.id,
    name: row.name,
    email: row.email,
    avatarUrl: row.avatar_url || null,
    role: row.role || "author",
    emailVerification: Boolean(row.email_verified),
    authProvider: row.auth_provider || "email",
    providers,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export function getUserProviders(userId) {
  const db = getDb();
  return db
    .prepare(`SELECT provider FROM oauth_accounts WHERE user_id = ?`)
    .all(userId)
    .map((r) => r.provider);
}

export function getUserById(userId) {
  if (!userId) return null;
  const db = getDb();
  const row = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId);
  if (!row) return null;
  return formatUser(row, getUserProviders(row.id));
}

export function getUserByEmail(email) {
  if (!email) return null;
  const normalized = String(email).trim().toLowerCase();
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM users WHERE LOWER(email) = ?`)
    .get(normalized);
  if (!row) return null;
  return formatUser(row, getUserProviders(row.id));
}

export function syncEmailUser({ id, email, name, emailVerified = false }) {
  if (!id || !email) return null;
  const db = getDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  const now = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    const byId = db.prepare(`SELECT * FROM users WHERE id = ?`).get(id);
    const byEmail = db
      .prepare(`SELECT * FROM users WHERE LOWER(email) = ?`)
      .get(normalizedEmail);

    if (byId) {
      db.prepare(
        `UPDATE users
         SET name = ?, email = ?, email_verified = ?, last_login_at = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        name || byId.name,
        normalizedEmail,
        emailVerified ? 1 : byId.email_verified,
        now,
        now,
        id
      );
      db.exec("COMMIT");
      return getUserById(id);
    }

    if (byEmail) {
      db.prepare(
        `UPDATE users
         SET name = COALESCE(NULLIF(?, ''), name),
             email_verified = ?,
             last_login_at = ?,
             updated_at = ?
         WHERE id = ?`
      ).run(
        name || "",
        emailVerified ? 1 : byEmail.email_verified,
        now,
        now,
        byEmail.id
      );
      db.exec("COMMIT");
      return getUserById(byEmail.id);
    }

    db.prepare(
      `INSERT INTO users (id, email, name, avatar_url, role, email_verified, auth_provider, created_at, updated_at, last_login_at)
       VALUES (?, ?, ?, NULL, 'author', ?, 'email', ?, ?, ?)`
    ).run(id, normalizedEmail, name || "Author", emailVerified ? 1 : 0, now, now, now);

    db.exec("COMMIT");
    return getUserById(id);
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function upsertGoogleUser({
  sub,
  email,
  emailVerified = false,
  name,
  picture = null,
  preferredUserId = null,
}) {
  if (!sub || !email) {
    throw new Error("Google profile missing required subject or email.");
  }

  const db = getDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  const displayName = String(name || normalizedEmail.split("@")[0] || "Reader").trim();
  const now = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    const existingOAuth = db
      .prepare(
        `SELECT * FROM oauth_accounts WHERE provider = 'google' AND provider_user_id = ?`
      )
      .get(sub);

    if (existingOAuth) {
      const existingUser = db
        .prepare(`SELECT * FROM users WHERE id = ?`)
        .get(existingOAuth.user_id);

      if (existingUser) {
        db.prepare(
          `UPDATE users
           SET name = ?,
               avatar_url = COALESCE(?, avatar_url),
               email_verified = ?,
               last_login_at = ?,
               updated_at = ?
           WHERE id = ?`
        ).run(
          displayName,
          picture || existingUser.avatar_url,
          emailVerified ? 1 : existingUser.email_verified,
          now,
          now,
          existingUser.id
        );

        db.prepare(
          `UPDATE oauth_accounts
           SET email = ?, avatar_url = ?, updated_at = ?
           WHERE id = ?`
        ).run(normalizedEmail, picture, now, existingOAuth.id);

        db.exec("COMMIT");
        return {
          user: getUserById(existingUser.id),
          isNewUser: false,
          linkedExisting: false,
        };
      }
    }

    // Only link to an existing email account if Google verified the email
    const existingByEmail = emailVerified
      ? db.prepare(`SELECT * FROM users WHERE LOWER(email) = ?`).get(normalizedEmail)
      : null;

    if (existingByEmail) {
      const nextProvider =
        existingByEmail.auth_provider === "email" ? "mixed" : "google";

      db.prepare(
        `INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, email, avatar_url, created_at, updated_at)
         VALUES (?, ?, 'google', ?, ?, ?, ?, ?)`
      ).run(
        crypto.randomUUID(),
        existingByEmail.id,
        sub,
        normalizedEmail,
        picture,
        now,
        now
      );

      db.prepare(
        `UPDATE users
         SET avatar_url = COALESCE(avatar_url, ?),
             email_verified = 1,
             auth_provider = ?,
             last_login_at = ?,
             updated_at = ?
         WHERE id = ?`
      ).run(picture, nextProvider, now, now, existingByEmail.id);

      db.exec("COMMIT");
      return {
        user: getUserById(existingByEmail.id),
        isNewUser: false,
        linkedExisting: true,
      };
    }

    const newUserId = preferredUserId || crypto.randomUUID();
    db.prepare(
      `INSERT INTO users (id, email, name, avatar_url, role, email_verified, auth_provider, created_at, updated_at, last_login_at)
       VALUES (?, ?, ?, ?, 'author', ?, 'google', ?, ?, ?)`
    ).run(
      newUserId,
      normalizedEmail,
      displayName,
      picture,
      emailVerified ? 1 : 0,
      now,
      now,
      now
    );

    db.prepare(
      `INSERT INTO oauth_accounts (id, user_id, provider, provider_user_id, email, avatar_url, created_at, updated_at)
       VALUES (?, ?, 'google', ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      newUserId,
      sub,
      normalizedEmail,
      picture,
      now,
      now
    );

    db.exec("COMMIT");
    return {
      user: getUserById(newUserId),
      isNewUser: true,
      linkedExisting: false,
    };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function createAuthSession(userId, ttlMs = 7 * 24 * 60 * 60 * 1000) {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();

  db.prepare(
    `INSERT INTO auth_sessions (id, user_id, token_hash, expires_at, created_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    userId,
    tokenHash,
    expiresAt,
    now.toISOString(),
    now.toISOString()
  );

  return { rawToken, expiresAt };
}

export function getSessionUserByToken(rawToken) {
  if (!rawToken) return null;
  const db = getDb();
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const session = db
    .prepare(`SELECT id, user_id, expires_at FROM auth_sessions WHERE token_hash = ?`)
    .get(tokenHash);

  if (!session) return null;

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    db.prepare(`DELETE FROM auth_sessions WHERE id = ?`).run(session.id);
    return null;
  }

  db.prepare(`UPDATE auth_sessions SET last_seen_at = ? WHERE id = ?`).run(
    new Date().toISOString(),
    session.id
  );

  return getUserById(session.user_id);
}

export function deleteAuthSessionByToken(rawToken) {
  if (!rawToken) return false;
  const db = getDb();
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const res = db
    .prepare(`DELETE FROM auth_sessions WHERE token_hash = ?`)
    .run(tokenHash);
  return res.changes > 0;
}
