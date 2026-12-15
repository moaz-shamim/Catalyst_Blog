/* eslint-env node */
import crypto from "node:crypto";
import {
  cleanupPostEngagement,
  createAuthSession,
  createComment,
  deleteAuthSessionByToken,
  deleteComment,
  getCommentById,
  getEngagementSummaries,
  getPostCounts,
  getPostEngagement,
  getRecentEngagementForPosts,
  getSessionUserByToken,
  recordView,
  syncEmailUser,
  toggleLike,
  updateComment,
  upsertGoogleUser,
} from "./db.js";
import {
  ensureAppwriteUserId,
  extractBearerToken,
  getAppwritePost,
  listAllAppwritePosts,
  verifyAppwriteUser,
} from "./appwriteClient.js";
import {
  buildGoogleAuthorizationUrl,
  clearSessionCookie,
  consumeOAuthStateCookie,
  createOAuthStateCookie,
  exchangeGoogleCodeForProfile,
  extractSessionTokenFromCookie,
  getGoogleOAuthConfig,
  setSessionCookie,
} from "./googleAuth.js";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_COMMENT_LENGTH = 2000;

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
}

function redirect(res, location) {
  res.statusCode = 302;
  res.setHeader("Location", location);
  res.setHeader("Cache-Control", "no-store");
  res.end();
}

async function verifyRequestUser(req) {
  const jwt = extractBearerToken(req);
  if (jwt) {
    const appwriteUser = await verifyAppwriteUser(jwt);
    if (appwriteUser?.$id) {
      const synced = syncEmailUser({
        id: appwriteUser.$id,
        email: appwriteUser.email,
        name: appwriteUser.name,
        emailVerified: Boolean(appwriteUser.emailVerification),
      });
      return {
        ...appwriteUser,
        avatarUrl: synced?.avatarUrl || null,
        role: synced?.role || "author",
        authProvider: synced?.authProvider || "email",
        providers: synced?.providers || [],
      };
    }
  }

  const sessionToken = extractSessionTokenFromCookie(req);
  if (sessionToken) {
    return getSessionUserByToken(sessionToken);
  }

  return null;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Request payload too large"), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error("Invalid JSON body"), { statusCode: 400 }));
      }
    });

    req.on("error", (err) => reject(err));
  });
}

function getVisitorKey(req, user, body = {}) {
  if (user?.$id) return `user:${user.$id}`;
  const rawId =
    req.headers?.["x-visitor-id"] ||
    body.visitorId ||
    req.socket?.remoteAddress ||
    "anonymous";
  const cleaned = String(rawId).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  if (cleaned) return `anon:${cleaned}`;
  const fallback = crypto
    .createHash("sha256")
    .update(String(req.headers?.["user-agent"] || "guest"))
    .digest("hex")
    .slice(0, 24);
  return `anon:${fallback}`;
}

function estimateReadingMinutes(html = "") {
  const text = String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").filter(Boolean).length : 0;
  return Math.max(1, Math.ceil(words / 225));
}

function pickPostSummaryFields(post, counts, currentUserId = null) {
  return {
    $id: post.$id,
    title: post.title,
    category: post.category || "General",
    status: post.status || "active",
    featuredImage: post.featuredImage || null,
    userId: post.userId,
    userName: post.userName || "Anonymous",
    $createdAt: post.$createdAt,
    $updatedAt: post.$updatedAt,
    readingMinutes: estimateReadingMinutes(post.content),
    viewsCount: counts?.viewsCount || 0,
    likesCount: counts?.likesCount || 0,
    commentsCount: counts?.commentsCount || 0,
    lastEngagedAt: counts?.lastEngagedAt || null,
    isOwnedByCurrentUser: currentUserId ? post.userId === currentUserId : false,
  };
}

/**
 * Handles all `/api/*` HTTP requests. Returns `true` if handled, `false` otherwise.
 */
export async function handleApiRequest(req, res) {
  const urlObj = new URL(req.url || "/", "http://localhost");
  const pathname = urlObj.pathname;

  if (!pathname.startsWith("/api/")) {
    return false;
  }

  // CORS support for standalone server setups
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Visitor-Id"
  );
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return true;
  }

  try {
    if (req.method === "GET" && pathname === "/api/health") {
      sendJson(res, 200, { ok: true, timestamp: new Date().toISOString() });
      return true;
    }

    const jwt = extractBearerToken(req);

    // GET /api/auth/providers
    if (req.method === "GET" && pathname === "/api/auth/providers") {
      const googleCfg = getGoogleOAuthConfig(req);
      sendJson(res, 200, {
        google: {
          configured: googleCfg.serverConfigured || googleCfg.appwriteGoogleEnabled,
          mode: googleCfg.serverConfigured
            ? "server"
            : googleCfg.appwriteGoogleEnabled
            ? "appwrite"
            : null,
        },
      });
      return true;
    }

    // GET /api/auth/session
    if (req.method === "GET" && pathname === "/api/auth/session") {
      const user = await verifyRequestUser(req);
      sendJson(res, 200, {
        authenticated: Boolean(user),
        user: user || null,
      });
      return true;
    }

    // POST /api/auth/sync (syncs Appwrite email/OAuth user into unified SQLite user table)
    if (req.method === "POST" && pathname === "/api/auth/sync") {
      const user = await verifyRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: "Authentication required." });
        return true;
      }
      sendJson(res, 200, { user });
      return true;
    }

    // POST /api/auth/logout
    if (req.method === "POST" && pathname === "/api/auth/logout") {
      const sessionToken = extractSessionTokenFromCookie(req);
      if (sessionToken) {
        deleteAuthSessionByToken(sessionToken);
      }
      clearSessionCookie(req, res);
      sendJson(res, 200, { ok: true });
      return true;
    }

    // GET /api/auth/google/start
    if (req.method === "GET" && pathname === "/api/auth/google/start") {
      const googleCfg = getGoogleOAuthConfig(req);
      if (!googleCfg.serverConfigured) {
        redirect(res, "/login?auth_error=google_not_configured");
        return true;
      }

      const redirectTo = urlObj.searchParams.get("redirect") || "/";
      const { state, codeChallenge } = createOAuthStateCookie(
        req,
        res,
        redirectTo
      );
      const authUrl = buildGoogleAuthorizationUrl({
        clientId: googleCfg.clientId,
        redirectUri: googleCfg.redirectUri,
        state,
        codeChallenge,
      });
      redirect(res, authUrl);
      return true;
    }

    // GET /api/auth/google/callback
    if (req.method === "GET" && pathname === "/api/auth/google/callback") {
      const oauthError = urlObj.searchParams.get("error");
      if (oauthError) {
        consumeOAuthStateCookie(req, res);
        const mapped =
          oauthError === "access_denied" ? "cancelled" : "oauth_failed";
        redirect(res, `/login?auth_error=${mapped}`);
        return true;
      }

      const code = urlObj.searchParams.get("code");
      const returnedState = urlObj.searchParams.get("state");
      const savedState = consumeOAuthStateCookie(req, res);

      if (
        !code ||
        !returnedState ||
        !savedState ||
        savedState.state !== returnedState
      ) {
        redirect(res, "/login?auth_error=invalid_state");
        return true;
      }

      const googleCfg = getGoogleOAuthConfig(req);
      if (!googleCfg.serverConfigured) {
        redirect(res, "/login?auth_error=google_not_configured");
        return true;
      }

      try {
        const profile = await exchangeGoogleCodeForProfile({
          code,
          codeVerifier: savedState.codeVerifier,
          clientId: googleCfg.clientId,
          clientSecret: googleCfg.clientSecret,
          redirectUri: googleCfg.redirectUri,
        });

        if (!profile.emailVerified) {
          redirect(res, "/login?auth_error=unverified_email");
          return true;
        }

        const appwriteUserId = await ensureAppwriteUserId({
          email: profile.email,
          name: profile.name,
        });

        const { user, isNewUser, linkedExisting } = upsertGoogleUser({
          sub: profile.sub,
          email: profile.email,
          emailVerified: profile.emailVerified,
          name: profile.name,
          picture: profile.picture,
          preferredUserId: appwriteUserId,
        });

        const { rawToken } = createAuthSession(user.$id);
        setSessionCookie(req, res, rawToken);

        const nextParams = new URLSearchParams({
          provider: "google",
          next: savedState.redirectTo || "/",
        });
        if (isNewUser) nextParams.set("welcome", "1");
        if (linkedExisting) nextParams.set("linked", "1");

        redirect(res, `/auth/callback?${nextParams.toString()}`);
        return true;
      } catch (err) {
        console.error("Google OAuth callback error:", err);
        redirect(res, "/login?auth_error=oauth_failed");
        return true;
      }
    }

    // POST /api/posts/engagement-summary
    if (req.method === "POST" && pathname === "/api/posts/engagement-summary") {
      const body = await readJsonBody(req);
      const postIds = Array.isArray(body.postIds) ? body.postIds.slice(0, 200) : [];
      const summaries = getEngagementSummaries(postIds);
      sendJson(res, 200, { summaries });
      return true;
    }

    // GET /api/dashboard
    if (req.method === "GET" && pathname === "/api/dashboard") {
      const user = await verifyRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: "Authentication required to view dashboard." });
        return true;
      }

      const allPosts = await listAllAppwritePosts(jwt);
      const publishedPosts = allPosts.filter((p) => p.status !== "inactive");
      const userDrafts = allPosts.filter(
        (p) => p.status === "inactive" && p.userId === user.$id
      );
      const authorPosts = allPosts.filter((p) => p.userId === user.$id);

      const publishedIds = publishedPosts.map((p) => p.$id);
      const summaries = getEngagementSummaries(publishedIds);
      const { recentActivity } = getRecentEngagementForPosts(publishedIds, {
        commentLimit: 15,
        activityLimit: 15,
      });

      const postLookup = new Map(allPosts.map((p) => [p.$id, p]));

      let totalViews = 0;
      let totalLikes = 0;
      let totalComments = 0;
      const categoryMap = new Map();
      const authorSet = new Set();

      for (const post of publishedPosts) {
        if (post.userId) authorSet.add(post.userId);
        const counts = summaries[post.$id] || {
          viewsCount: 0,
          likesCount: 0,
          commentsCount: 0,
        };
        totalViews += counts.viewsCount;
        totalLikes += counts.likesCount;
        totalComments += counts.commentsCount;

        const category = post.category || "General";
        const catStats = categoryMap.get(category) || {
          category,
          postsCount: 0,
          viewsCount: 0,
          likesCount: 0,
          commentsCount: 0,
        };
        catStats.postsCount += 1;
        catStats.viewsCount += counts.viewsCount;
        catStats.likesCount += counts.likesCount;
        catStats.commentsCount += counts.commentsCount;
        categoryMap.set(category, catStats);
      }

      const visibleForRecent = [...publishedPosts, ...userDrafts].sort(
        (a, b) => new Date(b.$createdAt) - new Date(a.$createdAt)
      );

      const recentPosts = visibleForRecent
        .slice(0, 8)
        .map((post) => pickPostSummaryFields(post, summaries[post.$id], user.$id));

      const topPosts = [...publishedPosts]
        .map((post) => pickPostSummaryFields(post, summaries[post.$id], user.$id))
        .sort((a, b) => {
          const scoreA = a.likesCount * 3 + a.commentsCount * 5 + a.viewsCount;
          const scoreB = b.likesCount * 3 + b.commentsCount * 5 + b.viewsCount;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return new Date(b.$createdAt) - new Date(a.$createdAt);
        })
        .slice(0, 5);

      const enrichedActivity = recentActivity.map((item) => {
        const post = postLookup.get(item.postId);
        return {
          ...item,
          postTitle: post?.title || "Untitled article",
          postCategory: post?.category || "General",
          postAuthorId: post?.userId || null,
          postAuthorName: post?.userName || "Author",
          isOnOwnPost: post?.userId === user.$id,
        };
      });

      const categoryBreakdown = Array.from(categoryMap.values()).sort(
        (a, b) => b.postsCount - a.postsCount
      );

      sendJson(res, 200, {
        summary: {
          publishedCount: publishedPosts.length,
          draftsCount: userDrafts.length,
          totalVisiblePosts: publishedPosts.length + userDrafts.length,
          totalViews,
          totalLikes,
          totalComments,
          totalAuthors: authorSet.size,
          authorTotalPosts: authorPosts.length,
          authorPublishedCount: authorPosts.filter((p) => p.status !== "inactive").length,
          authorDraftsCount: userDrafts.length,
        },
        recentPosts,
        topPosts,
        recentActivity: enrichedActivity,
        categoryBreakdown,
      });
      return true;
    }

    // GET /api/workspace (Strictly scoped to authenticated author)
    if (req.method === "GET" && pathname === "/api/workspace") {
      const user = await verifyRequestUser(req);
      if (!user) {
        sendJson(res, 401, {
          error: "Authentication required to access Author Workspace.",
        });
        return true;
      }

      const allPosts = await listAllAppwritePosts(jwt);
      const authorPosts = allPosts
        .filter((post) => post.userId === user.$id)
        .sort((a, b) => new Date(b.$createdAt) - new Date(a.$createdAt));

      const authorPostIds = authorPosts.map((p) => p.$id);
      const summaries = getEngagementSummaries(authorPostIds);
      const { recentComments, recentActivity } = getRecentEngagementForPosts(
        authorPostIds,
        { commentLimit: 20, activityLimit: 25 }
      );

      const postLookup = new Map(authorPosts.map((p) => [p.$id, p]));

      let publishedCount = 0;
      let draftsCount = 0;
      let totalViews = 0;
      let totalLikes = 0;
      let totalComments = 0;
      let totalReadingMinutes = 0;

      const enrichedPosts = authorPosts.map((post) => {
        const isDraft = post.status === "inactive";
        if (isDraft) draftsCount += 1;
        else publishedCount += 1;

        const counts = summaries[post.$id] || {
          viewsCount: 0,
          likesCount: 0,
          commentsCount: 0,
          lastEngagedAt: null,
        };

        totalViews += counts.viewsCount;
        totalLikes += counts.likesCount;
        totalComments += counts.commentsCount;

        const summaryPost = pickPostSummaryFields(post, counts, user.$id);
        totalReadingMinutes += summaryPost.readingMinutes;
        return summaryPost;
      });

      const topPerformingPost =
        [...enrichedPosts].sort((a, b) => {
          const scoreA = a.likesCount * 3 + a.commentsCount * 5 + a.viewsCount;
          const scoreB = b.likesCount * 3 + b.commentsCount * 5 + b.viewsCount;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return new Date(b.$createdAt) - new Date(a.$createdAt);
        })[0] || null;

      const enrichedComments = recentComments.map((comment) => {
        const post = postLookup.get(comment.postId);
        return {
          ...comment,
          postTitle: post?.title || "Untitled article",
          postStatus: post?.status || "active",
        };
      });

      const enrichedActivity = recentActivity.map((item) => {
        const post = postLookup.get(item.postId);
        return {
          ...item,
          postTitle: post?.title || "Untitled article",
        };
      });

      sendJson(res, 200, {
        author: {
          id: user.$id,
          name: user.name,
          email: user.email,
        },
        summary: {
          totalBlogs: authorPosts.length,
          publishedCount,
          draftsCount,
          totalViews,
          totalLikes,
          totalComments,
          totalReadingMinutes,
        },
        posts: enrichedPosts,
        topPerformingPost,
        recentComments: enrichedComments,
        recentActivity: enrichedActivity,
      });
      return true;
    }

    // Routes for /api/posts/:postId/...
    const postEngagementMatch = pathname.match(/^\/api\/posts\/([^/]+)\/engagement$/);
    if (postEngagementMatch) {
      const postId = decodeURIComponent(postEngagementMatch[1]);

      if (req.method === "GET") {
        const user = await verifyRequestUser(req);
        const engagement = getPostEngagement(postId, user?.$id || null);
        sendJson(res, 200, engagement);
        return true;
      }

      if (req.method === "DELETE") {
        const user = await verifyRequestUser(req);
        if (!user) {
          sendJson(res, 401, { error: "Authentication required." });
          return true;
        }
        const post = await getAppwritePost(postId, jwt);
        if (post && post.userId !== user.$id) {
          sendJson(res, 403, { error: "Only the post author can remove engagement data." });
          return true;
        }
        cleanupPostEngagement(postId);
        sendJson(res, 200, { deleted: true, postId });
        return true;
      }
    }

    const postViewMatch = pathname.match(/^\/api\/posts\/([^/]+)\/view$/);
    if (req.method === "POST" && postViewMatch) {
      const postId = decodeURIComponent(postViewMatch[1]);
      const body = await readJsonBody(req);
      const user = await verifyRequestUser(req);
      const post = await getAppwritePost(postId, jwt);

      if (!post) {
        sendJson(res, 404, { error: "Post not found." });
        return true;
      }

      // Do not inflate published view metrics when viewing a draft
      if (post.status === "inactive") {
        const counts = getPostCounts(postId);
        sendJson(res, 200, {
          postId,
          viewsCount: counts.viewsCount,
          recorded: false,
        });
        return true;
      }

      const viewerKey = getVisitorKey(req, user, body);
      const result = recordView({
        postId,
        viewerKey,
        userId: user?.$id || null,
      });
      sendJson(res, 200, result);
      return true;
    }

    const postLikeMatch = pathname.match(/^\/api\/posts\/([^/]+)\/like$/);
    if (req.method === "POST" && postLikeMatch) {
      const postId = decodeURIComponent(postLikeMatch[1]);
      const user = await verifyRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: "Please sign in to like articles." });
        return true;
      }

      const post = await getAppwritePost(postId, jwt);
      if (!post) {
        sendJson(res, 404, { error: "Post not found." });
        return true;
      }
      if (post.status === "inactive" && post.userId !== user.$id) {
        sendJson(res, 403, { error: "Cannot like an unpublished draft." });
        return true;
      }

      const result = toggleLike({
        postId,
        userId: user.$id,
        userName: user.name || user.email || "Reader",
      });
      sendJson(res, 200, result);
      return true;
    }

    const postCommentsMatch = pathname.match(/^\/api\/posts\/([^/]+)\/comments$/);
    if (postCommentsMatch) {
      const postId = decodeURIComponent(postCommentsMatch[1]);

      if (req.method === "GET") {
        const { comments, commentsCount } = getPostEngagement(postId, null);
        sendJson(res, 200, { postId, commentsCount, comments });
        return true;
      }

      if (req.method === "POST") {
        const user = await verifyRequestUser(req);
        if (!user) {
          sendJson(res, 401, { error: "Please sign in to post a comment." });
          return true;
        }

        const body = await readJsonBody(req);
        const content = typeof body.content === "string" ? body.content.trim() : "";
        if (!content) {
          sendJson(res, 400, { error: "Comment cannot be empty." });
          return true;
        }
        if (content.length > MAX_COMMENT_LENGTH) {
          sendJson(res, 400, {
            error: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`,
          });
          return true;
        }

        const post = await getAppwritePost(postId, jwt);
        if (!post) {
          sendJson(res, 404, { error: "Post not found." });
          return true;
        }
        if (post.status === "inactive" && post.userId !== user.$id) {
          sendJson(res, 403, { error: "Cannot comment on an unpublished draft." });
          return true;
        }

        const created = createComment({
          postId,
          userId: user.$id,
          userName: user.name || user.email || "Reader",
          userEmail: user.email || null,
          content,
        });
        sendJson(res, 201, created);
        return true;
      }
    }

    // Routes for /api/comments/:commentId
    const commentMatch = pathname.match(/^\/api\/comments\/([^/]+)$/);
    if (commentMatch) {
      const commentId = decodeURIComponent(commentMatch[1]);
      const user = await verifyRequestUser(req);
      if (!user) {
        sendJson(res, 401, { error: "Authentication required." });
        return true;
      }

      const existing = getCommentById(commentId);
      if (!existing) {
        sendJson(res, 404, { error: "Comment not found." });
        return true;
      }

      if (req.method === "PATCH") {
        if (existing.userId !== user.$id) {
          sendJson(res, 403, { error: "You can only edit your own comments." });
          return true;
        }

        const body = await readJsonBody(req);
        const content = typeof body.content === "string" ? body.content.trim() : "";
        if (!content) {
          sendJson(res, 400, { error: "Comment cannot be empty." });
          return true;
        }
        if (content.length > MAX_COMMENT_LENGTH) {
          sendJson(res, 400, {
            error: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`,
          });
          return true;
        }

        const updated = updateComment({ commentId, content });
        sendJson(res, 200, { comment: updated });
        return true;
      }

      if (req.method === "DELETE") {
        let canDelete = existing.userId === user.$id;
        if (!canDelete) {
          const post = await getAppwritePost(existing.postId, jwt);
          canDelete = Boolean(post && post.userId === user.$id);
        }

        if (!canDelete) {
          sendJson(res, 403, {
            error: "You do not have permission to delete this comment.",
          });
          return true;
        }

        const result = deleteComment(commentId);
        sendJson(res, 200, result);
        return true;
      }
    }

    sendJson(res, 404, { error: "API route not found." });
    return true;
  } catch (error) {
    console.error("API Error:", error);
    const statusCode = error?.statusCode || 500;
    sendJson(res, statusCode, {
      error: error?.message || "Internal server error",
    });
    return true;
  }
}
