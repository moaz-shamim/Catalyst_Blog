import parse from "html-react-parser";

export const CATEGORIES = [
  "Web Tech",
  "Tech & Gadgets",
  "Science & Innovation",
  "Personal Finance",
  "Arts & Culture",
  "Travel Dest",
  "Other",
];

export function getPostText(content = "") {
  if (typeof window === "undefined") return String(content).replace(/<[^>]*>/g, " ");
  const element = document.createElement("div");
  element.innerHTML = String(content);
  return (element.textContent || element.innerText || "").replace(/\s+/g, " ").trim();
}

export function getPostTags(post) {
  const tags = post?.tags || post?.tag;
  if (Array.isArray(tags)) return tags;
  if (typeof tags === "string") return tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  return [];
}

export function filterAndSortPosts(posts, { search = "", category = "", author = "", sort = "newest" } = {}) {
  const normalizedSearch = search.trim().toLowerCase();
  const filtered = posts.filter((post) => {
    const searchable = [
      post.title,
      getPostText(post.content),
      post.userName,
      post.author,
      post.category,
      ...getPostTags(post),
    ].filter(Boolean).join(" ").toLowerCase();

    return (!normalizedSearch || searchable.includes(normalizedSearch))
      && (!category || post.category === category)
      && (!author || (post.userName || post.author) === author);
  });

  return [...filtered].sort((a, b) => {
    if (sort === "oldest") return new Date(a.$createdAt) - new Date(b.$createdAt);
    if (sort === "titleAsc") return (a.title || "").localeCompare(b.title || "");
    if (sort === "titleDesc") return (b.title || "").localeCompare(a.title || "");
    return new Date(b.$createdAt) - new Date(a.$createdAt);
  });
}

export function getReadingMinutes(content) {
  const words = getPostText(content).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 225));
}

export function formatPostDate(dateString, options = {}) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString).slice(0, 10);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return String(dateString).slice(0, 16);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatRelativeTime(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatPostDate(dateString);
}

export function getAuthorInitials(name = "Author") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export { parse };
