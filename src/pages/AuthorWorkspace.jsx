import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  FiActivity,
  FiAlertCircle,
  FiAward,
  FiBookOpen,
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiEdit3,
  FiEye,
  FiFileText,
  FiHeart,
  FiMessageSquare,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
} from "react-icons/fi";
import databaseService from "../appwrite/dataBase";
import storageService from "../appwrite/storage";
import engagementService from "../services/engagementService";
import {
  formatDateTime,
  formatPostDate,
  formatRelativeTime,
  getAuthorInitials,
} from "../utils/postUtils";
import {
  ActivityFeed,
  Badge,
  Button,
  Container,
  EmptyState,
  Modal,
  Select,
  SkeletonBox,
  UserAvatar,
} from "../components";

export default function AuthorWorkspace() {
  const navigate = useNavigate();
  const userData = useSelector((state) => state.auth.userData);

  const [workspace, setWorkspace] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [query, setQuery] = useState("");

  const [postToDelete, setPostToDelete] = useState(null);
  const [isDeletingPost, setIsDeletingPost] = useState(false);
  const [togglingPostId, setTogglingPostId] = useState(null);

  const [commentToDelete, setCommentToDelete] = useState(null);
  const [isDeletingComment, setIsDeletingComment] = useState(false);

  const loadWorkspace = useCallback(async ({ silent = false } = {}) => {
    if (silent) setIsRefreshing(true);
    else setIsLoading(true);
    setError("");

    try {
      const data = await engagementService.getAuthorWorkspace();
      setWorkspace(data);
    } catch (err) {
      const message = err?.message || "Failed to load Author Workspace.";
      setError(message);
      if (silent) toast.error(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace, userData?.$id]);

  const summary = workspace?.summary || {
    totalBlogs: 0,
    publishedCount: 0,
    draftsCount: 0,
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
    totalReadingMinutes: 0,
  };

  const posts = useMemo(() => workspace?.posts || [], [workspace]);
  const topPerformingPost = workspace?.topPerformingPost || null;
  const recentComments = workspace?.recentComments || [];
  const recentActivity = workspace?.recentActivity || [];

  const filteredPosts = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const list = posts.filter((post) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && post.status !== "inactive") ||
        (statusFilter === "inactive" && post.status === "inactive");
      const matchesSearch =
        !normalized ||
        post.title?.toLowerCase().includes(normalized) ||
        post.category?.toLowerCase().includes(normalized);
      return matchesStatus && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "likes") return (b.likesCount || 0) - (a.likesCount || 0);
      if (sortBy === "comments")
        return (b.commentsCount || 0) - (a.commentsCount || 0);
      if (sortBy === "views") return (b.viewsCount || 0) - (a.viewsCount || 0);
      return new Date(b.$createdAt) - new Date(a.$createdAt);
    });
  }, [posts, statusFilter, query, sortBy]);

  const handleToggleStatus = async (post) => {
    if (togglingPostId) return;
    const nextStatus = post.status === "inactive" ? "active" : "inactive";
    setTogglingPostId(post.$id);
    try {
      const updated = await databaseService.updatePost(post.$id, {
        status: nextStatus,
      });
      if (updated) {
        toast.success(
          nextStatus === "active"
            ? `"${post.title}" published!`
            : `"${post.title}" moved to drafts.`
        );
        await loadWorkspace({ silent: true });
      } else {
        toast.error("Failed to update article status.");
      }
    } catch {
      toast.error("An error occurred while updating status.");
    } finally {
      setTogglingPostId(null);
    }
  };

  const confirmDeletePost = async () => {
    if (!postToDelete) return;
    setIsDeletingPost(true);
    try {
      const ok = await databaseService.deletePost(postToDelete.$id);
      if (ok) {
        if (postToDelete.featuredImage) {
          storageService.deleteFile(postToDelete.featuredImage);
        }
        await engagementService
          .cleanupPostEngagement(postToDelete.$id)
          .catch(() => {});
        toast.success("Article deleted successfully!");
        setPostToDelete(null);
        await loadWorkspace({ silent: true });
      } else {
        toast.error("Failed to delete the article.");
      }
    } catch {
      toast.error("An error occurred while deleting the article.");
    } finally {
      setIsDeletingPost(false);
    }
  };

  const confirmDeleteComment = async () => {
    if (!commentToDelete) return;
    setIsDeletingComment(true);
    try {
      await engagementService.deleteComment(commentToDelete.id);
      toast.success("Comment removed from your article.");
      setCommentToDelete(null);
      await loadWorkspace({ silent: true });
    } catch (err) {
      toast.error(err?.message || "Failed to delete comment.");
    } finally {
      setIsDeletingComment(false);
    }
  };

  return (
    <div className="w-full py-10 sm:py-12">
      <Container className="space-y-8">
        {/* Profile & Workspace Header */}
        <div className="editorial-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar
              src={userData?.avatarUrl}
              name={userData?.name}
              size="xl"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink truncate">
                  {userData?.name || "Author"}&apos;s Workspace
                </h1>
                <Badge variant="brand">Author Only</Badge>
              </div>
              <p className="text-sm text-ink-secondary truncate mt-0.5">
                {userData?.email || "Monitor your stories, engagement, and reader comments"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex rounded-xl border border-line bg-subtle/60 p-1">
              <Link
                to="/dashboard"
                className="rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium text-ink-secondary hover:text-ink transition-colors"
              >
                Dashboard
              </Link>
              <Link
                to="/workspace"
                className="rounded-lg bg-brand px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white dark:text-zinc-950 shadow-xs"
              >
                Author Workspace
              </Link>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => loadWorkspace({ silent: true })}
              disabled={isLoading || isRefreshing}
            >
              <FiRefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>

            <Button size="sm" onClick={() => navigate("/add-post")}>
              <FiEdit3 className="h-3.5 w-3.5" />
              New Article
            </Button>
          </div>
        </div>

        {error && !workspace ? (
          <div
            role="alert"
            className="editorial-card p-8 text-center flex flex-col items-center gap-3"
          >
            <FiAlertCircle className="h-9 w-9 text-rose-500" />
            <p className="text-base font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
            <Button variant="outline" size="sm" onClick={() => loadWorkspace()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            {/* Author Engagement & Content KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Total Blogs
                  </span>
                  <FiBookOpen className="h-4 w-4 text-brand" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.totalBlogs}
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Published
                  </span>
                  <FiCheckCircle className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.publishedCount}
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Drafts
                  </span>
                  <FiFileText className="h-4 w-4 text-amber-500" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.draftsCount}
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Views
                  </span>
                  <FiEye className="h-4 w-4 text-brand" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.totalViews}
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Likes
                  </span>
                  <FiHeart className="h-4 w-4 text-rose-500" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.totalLikes}
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Comments
                  </span>
                  <FiMessageSquare className="h-4 w-4 text-brand" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.totalComments}
                </p>
              </div>
            </div>

            {/* Highlight Bar: Top Performing Post & Writing Volume */}
            {!isLoading && posts.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {topPerformingPost && (
                  <div className="md:col-span-8 editorial-card p-5 bg-subtle/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <FiAward className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                          Top Performing Story
                        </p>
                        <Link
                          to={`/post/${topPerformingPost.$id}`}
                          className="font-serif text-lg font-bold text-ink hover:text-brand transition-colors line-clamp-1"
                        >
                          {topPerformingPost.title}
                        </Link>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-ink-secondary shrink-0 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <FiEye className="h-3.5 w-3.5 text-ink-muted" />
                        {topPerformingPost.viewsCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FiHeart className="h-3.5 w-3.5 text-rose-500" />
                        {topPerformingPost.likesCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FiMessageSquare className="h-3.5 w-3.5 text-brand" />
                        {topPerformingPost.commentsCount}
                      </span>
                    </div>
                  </div>
                )}

                <div className="md:col-span-4 editorial-card p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-subtle text-ink-secondary">
                      <FiClock className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                        Reading Volume
                      </p>
                      <p className="font-serif text-xl font-bold text-ink tabular-nums">
                        {summary.totalReadingMinutes} min
                      </p>
                    </div>
                  </div>
                  <Badge variant="neutral">{posts.length} stories</Badge>
                </div>
              </div>
            )}

            {/* Individual Blog Post Performance & Management */}
            <section className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="inline-flex rounded-xl border border-line bg-surface p-1 self-start">
                  {[
                    { id: "all", label: `All (${summary.totalBlogs})` },
                    {
                      id: "active",
                      label: `Published (${summary.publishedCount})`,
                    },
                    {
                      id: "inactive",
                      label: `Drafts (${summary.draftsCount})`,
                    },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                        statusFilter === tab.id
                          ? "bg-brand text-white dark:text-zinc-950 shadow-xs"
                          : "text-ink-secondary hover:text-ink"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="w-full sm:w-44">
                    <Select
                      aria-label="Sort posts"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      options={[
                        { value: "newest", label: "Newest first" },
                        { value: "views", label: "Most viewed" },
                        { value: "likes", label: "Most liked" },
                        { value: "comments", label: "Most commented" },
                      ]}
                    />
                  </div>

                  <div className="relative w-full sm:w-64">
                    <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Filter your articles..."
                      aria-label="Filter your articles"
                      className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                  </div>
                </div>
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  <SkeletonBox className="h-20 w-full" />
                  <SkeletonBox className="h-20 w-full" />
                  <SkeletonBox className="h-20 w-full" />
                </div>
              ) : filteredPosts.length === 0 ? (
                <EmptyState
                  icon={<FiEdit3 className="h-5 w-5" />}
                  title={
                    posts.length === 0
                      ? "You haven't written any stories yet"
                      : "No matching articles"
                  }
                  description={
                    posts.length === 0
                      ? "Start drafting your first article on Catalyst and track reader engagement right here."
                      : "Try switching status tabs or clearing your search query."
                  }
                  action={
                    posts.length === 0 ? (
                      <Button onClick={() => navigate("/add-post")}>
                        <FiEdit3 className="h-4 w-4" />
                        Write your first story
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setStatusFilter("all");
                          setQuery("");
                        }}
                      >
                        Clear filters
                      </Button>
                    )
                  }
                />
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block editorial-card overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-line bg-subtle/50 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                            <th className="py-3.5 px-5">Article</th>
                            <th className="py-3.5 px-4">Status</th>
                            <th className="py-3.5 px-4">Performance</th>
                            <th className="py-3.5 px-4">Created</th>
                            <th className="py-3.5 px-5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line text-sm">
                          {filteredPosts.map((post) => (
                            <tr
                              key={post.$id}
                              className="hover:bg-subtle/40 transition-colors"
                            >
                              <td className="py-4 px-5 max-w-md">
                                <div className="flex items-center gap-3.5">
                                  {post.featuredImage ? (
                                    <img
                                      src={storageService.getFileView(
                                        post.featuredImage
                                      )}
                                      alt={post.title}
                                      className="h-12 w-16 shrink-0 rounded-lg object-cover border border-line bg-subtle"
                                    />
                                  ) : (
                                    <div className="h-12 w-16 shrink-0 rounded-lg bg-subtle border border-line" />
                                  )}
                                  <div className="min-w-0">
                                    <Link
                                      to={`/post/${post.$id}`}
                                      className="font-serif text-base font-semibold text-ink hover:text-brand transition-colors line-clamp-1"
                                    >
                                      {post.title}
                                    </Link>
                                    <div className="mt-1 flex items-center gap-2 text-xs text-ink-muted">
                                      <span>{post.category || "General"}</span>
                                      <span>·</span>
                                      <span>{post.readingMinutes} min read</span>
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleToggleStatus(post)}
                                  disabled={togglingPostId === post.$id}
                                  title="Click to toggle Published / Draft"
                                  className="focus:outline-none"
                                >
                                  <Badge
                                    variant={
                                      post.status === "inactive"
                                        ? "warning"
                                        : "success"
                                    }
                                    dot
                                    className="cursor-pointer hover:opacity-80"
                                  >
                                    {togglingPostId === post.$id
                                      ? "Updating..."
                                      : post.status === "inactive"
                                      ? "Draft"
                                      : "Published"}
                                  </Badge>
                                </button>
                              </td>
                              <td className="py-4 px-4 whitespace-nowrap">
                                <div className="flex items-center gap-3.5 text-xs text-ink-secondary tabular-nums">
                                  <span
                                    className="inline-flex items-center gap-1"
                                    title="Views"
                                  >
                                    <FiEye className="h-3.5 w-3.5 text-ink-muted" />
                                    {post.viewsCount}
                                  </span>
                                  <span
                                    className="inline-flex items-center gap-1"
                                    title="Likes"
                                  >
                                    <FiHeart className="h-3.5 w-3.5 text-rose-500" />
                                    {post.likesCount}
                                  </span>
                                  <span
                                    className="inline-flex items-center gap-1"
                                    title="Comments"
                                  >
                                    <FiMessageSquare className="h-3.5 w-3.5 text-brand" />
                                    {post.commentsCount}
                                  </span>
                                </div>
                              </td>
                              <td className="py-4 px-4 whitespace-nowrap text-xs text-ink-secondary">
                                {formatPostDate(post.$createdAt)}
                              </td>
                              <td className="py-4 px-5 whitespace-nowrap text-right">
                                <div className="inline-flex items-center gap-1">
                                  <Link
                                    to={`/post/${post.$id}`}
                                    title="View article"
                                    aria-label={`View ${post.title}`}
                                    className="rounded-lg p-2 text-ink-secondary hover:text-ink hover:bg-subtle transition-colors"
                                  >
                                    <FiEye className="h-4 w-4" />
                                  </Link>
                                  <Link
                                    to={`/edit-post/${post.$id}`}
                                    title="Edit article"
                                    aria-label={`Edit ${post.title}`}
                                    className="rounded-lg p-2 text-ink-secondary hover:text-brand hover:bg-brand-soft transition-colors"
                                  >
                                    <FiEdit2 className="h-4 w-4" />
                                  </Link>
                                  <button
                                    type="button"
                                    title="Delete article"
                                    aria-label={`Delete ${post.title}`}
                                    onClick={() => setPostToDelete(post)}
                                    className="rounded-lg p-2 text-ink-secondary hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                  >
                                    <FiTrash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden space-y-3">
                    {filteredPosts.map((post) => (
                      <div key={post.$id} className="editorial-card p-4 space-y-3">
                        <div className="flex items-start gap-3">
                          {post.featuredImage && (
                            <img
                              src={storageService.getFileView(post.featuredImage)}
                              alt={post.title}
                              className="h-14 w-20 shrink-0 rounded-lg object-cover border border-line"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(post)}
                                disabled={togglingPostId === post.$id}
                              >
                                <Badge
                                  variant={
                                    post.status === "inactive"
                                      ? "warning"
                                      : "success"
                                  }
                                  dot
                                >
                                  {post.status === "inactive"
                                    ? "Draft"
                                    : "Published"}
                                </Badge>
                              </button>
                              <span className="text-[11px] text-ink-muted">
                                {formatPostDate(post.$createdAt)}
                              </span>
                            </div>
                            <Link
                              to={`/post/${post.$id}`}
                              className="font-serif text-base font-semibold text-ink line-clamp-2"
                            >
                              {post.title}
                            </Link>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-line">
                          <div className="flex items-center gap-3 text-xs text-ink-secondary tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <FiEye className="h-3.5 w-3.5 text-ink-muted" />
                              {post.viewsCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <FiHeart className="h-3.5 w-3.5 text-rose-500" />
                              {post.likesCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <FiMessageSquare className="h-3.5 w-3.5 text-brand" />
                              {post.commentsCount}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Link to={`/post/${post.$id}`}>
                              <Button variant="ghost" size="sm">
                                <FiEye className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                            <Link to={`/edit-post/${post.$id}`}>
                              <Button variant="ghost" size="sm">
                                <FiEdit2 className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setPostToDelete(post)}
                              className="text-rose-600 dark:text-rose-400"
                            >
                              <FiTrash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* Recent Comments on Author's Posts & Author Activity Feed */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-6 editorial-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
                  <div className="flex items-center gap-2">
                    <FiMessageSquare className="h-4 w-4 text-brand" />
                    <h2 className="font-serif text-xl font-bold text-ink">
                      Recent Comments on Your Posts
                    </h2>
                  </div>
                  <Badge variant="neutral">{recentComments.length}</Badge>
                </div>

                {isLoading ? (
                  <div className="space-y-3">
                    <SkeletonBox className="h-16 w-full" />
                    <SkeletonBox className="h-16 w-full" />
                  </div>
                ) : recentComments.length === 0 ? (
                  <EmptyState
                    icon={<FiMessageSquare className="h-5 w-5" />}
                    title="No comments yet"
                    description="Reader comments on your published stories will appear here for easy review and moderation."
                  />
                ) : (
                  <div className="divide-y divide-line">
                    {recentComments.map((comment) => (
                      <div
                        key={comment.id}
                        className="py-3.5 first:pt-0 last:pb-0 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand text-xs font-semibold">
                              {getAuthorInitials(comment.userName)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-ink truncate">
                                {comment.userName}
                              </p>
                              <p className="text-xs text-ink-muted truncate">
                                on{" "}
                                <Link
                                  to={`/post/${comment.postId}`}
                                  className="text-brand hover:underline"
                                >
                                  {comment.postTitle}
                                </Link>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <time
                              dateTime={comment.createdAt}
                              title={formatDateTime(comment.createdAt)}
                              className="text-[11px] text-ink-muted"
                            >
                              {formatRelativeTime(comment.createdAt)}
                            </time>
                            <button
                              type="button"
                              onClick={() => setCommentToDelete(comment)}
                              title="Remove comment"
                              aria-label="Remove comment"
                              className="rounded-lg p-1.5 text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            >
                              <FiTrash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm text-ink-secondary bg-subtle/50 border border-line rounded-xl px-3.5 py-2.5 whitespace-pre-wrap break-words">
                          {comment.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="lg:col-span-6 editorial-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
                  <div className="flex items-center gap-2">
                    <FiActivity className="h-4 w-4 text-brand" />
                    <h2 className="font-serif text-xl font-bold text-ink">
                      Your Engagement Activity
                    </h2>
                  </div>
                  <Badge variant="neutral">{recentActivity.length}</Badge>
                </div>

                {isLoading ? (
                  <div className="space-y-3">
                    <SkeletonBox className="h-16 w-full" />
                    <SkeletonBox className="h-16 w-full" />
                  </div>
                ) : (
                  <ActivityFeed
                    activities={recentActivity}
                    emptyTitle="No activity on your posts yet"
                    emptyDescription="Whenever a reader likes or comments on your articles, it will show up here automatically."
                  />
                )}
              </section>
            </div>
          </>
        )}
      </Container>

      <Modal
        isOpen={Boolean(postToDelete)}
        onClose={() => setPostToDelete(null)}
        title="Delete article?"
        description={`Are you sure you want to delete "${postToDelete?.title}"? This permanently removes the article, its cover image, and its likes/comments.`}
        confirmLabel={isDeletingPost ? "Deleting..." : "Delete article"}
        confirmVariant="danger"
        onConfirm={confirmDeletePost}
        loading={isDeletingPost}
      />

      <Modal
        isOpen={Boolean(commentToDelete)}
        onClose={() => setCommentToDelete(null)}
        title="Remove comment?"
        description={`Remove this comment by ${commentToDelete?.userName || "reader"} from "${commentToDelete?.postTitle}"?`}
        confirmLabel={isDeletingComment ? "Removing..." : "Remove comment"}
        confirmVariant="danger"
        onConfirm={confirmDeleteComment}
        loading={isDeletingComment}
      />
    </div>
  );
}
