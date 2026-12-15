import authService from "../appwrite/authentiation";

const VISITOR_STORAGE_KEY = "catalyst_visitor_id";

function getVisitorId() {
  if (typeof window === "undefined") return "server";
  try {
    let existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!existing) {
      existing =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(VISITOR_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return "guest";
  }
}

async function apiRequest(path, { method = "GET", body, requireAuth = false, includeAuth = true } = {}) {
  const send = async (forceRefresh = false) => {
    const headers = {
      "X-Visitor-Id": getVisitorId(),
    };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    if (includeAuth || requireAuth) {
      const token = await authService.getJWT({ forceRefresh });
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    return fetch(path, {
      method,
      headers,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  };

  let response = await send(false);
  if (response.status === 401 && (includeAuth || requireAuth)) {
    const refreshed = await authService.getJWT({ forceRefresh: true });
    if (refreshed) {
      response = await send(true);
    }
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return data;
}

const engagementService = {
  getPostEngagement(postId) {
    return apiRequest(`/api/posts/${encodeURIComponent(postId)}/engagement`);
  },

  getEngagementSummaries(postIds = []) {
    if (!Array.isArray(postIds) || postIds.length === 0) {
      return Promise.resolve({ summaries: {} });
    }
    return apiRequest("/api/posts/engagement-summary", {
      method: "POST",
      body: { postIds },
      includeAuth: false,
    });
  },

  recordView(postId) {
    return apiRequest(`/api/posts/${encodeURIComponent(postId)}/view`, {
      method: "POST",
      body: { visitorId: getVisitorId() },
    });
  },

  toggleLike(postId) {
    return apiRequest(`/api/posts/${encodeURIComponent(postId)}/like`, {
      method: "POST",
      requireAuth: true,
    });
  },

  addComment(postId, content) {
    return apiRequest(`/api/posts/${encodeURIComponent(postId)}/comments`, {
      method: "POST",
      body: { content },
      requireAuth: true,
    });
  },

  updateComment(commentId, content) {
    return apiRequest(`/api/comments/${encodeURIComponent(commentId)}`, {
      method: "PATCH",
      body: { content },
      requireAuth: true,
    });
  },

  deleteComment(commentId) {
    return apiRequest(`/api/comments/${encodeURIComponent(commentId)}`, {
      method: "DELETE",
      requireAuth: true,
    });
  },

  getDashboardAnalytics() {
    return apiRequest("/api/dashboard", {
      requireAuth: true,
    });
  },

  getAuthorWorkspace() {
    return apiRequest("/api/workspace", {
      requireAuth: true,
    });
  },

  cleanupPostEngagement(postId) {
    return apiRequest(`/api/posts/${encodeURIComponent(postId)}/engagement`, {
      method: "DELETE",
      requireAuth: true,
    });
  },
};

export default engagementService;
