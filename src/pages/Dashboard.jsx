import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowRight,
  FiBarChart2,
  FiBookOpen,
  FiCheckCircle,
  FiEdit3,
  FiEye,
  FiFileText,
  FiHeart,
  FiLayers,
  FiMessageSquare,
  FiRefreshCw,
  FiTrendingUp,
} from "react-icons/fi";
import engagementService from "../services/engagementService";
import storageService from "../appwrite/storage";
import { formatPostDate } from "../utils/postUtils";
import {
  ActivityFeed,
  Badge,
  Button,
  Container,
  EmptyState,
  SkeletonBox,
  UserAvatar,
} from "../components";

export default function Dashboard() {
  const navigate = useNavigate();
  const userData = useSelector((state) => state.auth.userData);

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (silent) setIsRefreshing(true);
    else setIsLoading(true);
    setError("");

    try {
      const response = await engagementService.getDashboardAnalytics();
      setData(response);
    } catch (err) {
      const message = err?.message || "Failed to load dashboard analytics.";
      setError(message);
      if (silent) toast.error(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, userData?.$id]);

  const summary = data?.summary || {
    publishedCount: 0,
    draftsCount: 0,
    totalVisiblePosts: 0,
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
    totalAuthors: 0,
    authorTotalPosts: 0,
    authorPublishedCount: 0,
    authorDraftsCount: 0,
  };

  const recentPosts = data?.recentPosts || [];
  const topPosts = data?.topPosts || [];
  const recentActivity = data?.recentActivity || [];
  const categoryBreakdown = data?.categoryBreakdown || [];
  const maxCategoryPosts = Math.max(
    1,
    ...categoryBreakdown.map((c) => c.postsCount || 0)
  );

  return (
    <div className="w-full py-10 sm:py-12">
      <Container className="space-y-8">
        {/* Dashboard Header & Workspace Switcher */}
        <div className="editorial-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar
              src={userData?.avatarUrl}
              name={userData?.name}
              size="xl"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                  Analytics Dashboard
                </h1>
                <Badge variant="brand">Live Database</Badge>
              </div>
              <p className="text-sm text-ink-secondary truncate mt-0.5">
                Real-time publishing metrics, reader engagement, and activity for{" "}
                {userData?.name || "your blog"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="inline-flex rounded-xl border border-line bg-subtle/60 p-1">
              <Link
                to="/dashboard"
                className="rounded-lg bg-brand px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white dark:text-zinc-950 shadow-xs"
              >
                Dashboard
              </Link>
              <Link
                to="/workspace"
                className="rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium text-ink-secondary hover:text-ink transition-colors"
              >
                Author Workspace
              </Link>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => loadDashboard({ silent: true })}
              disabled={isLoading || isRefreshing}
              aria-label="Refresh analytics"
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

        {error && !data ? (
          <div
            role="alert"
            className="editorial-card p-8 text-center flex flex-col items-center gap-3"
          >
            <FiAlertCircle className="h-9 w-9 text-rose-500" />
            <p className="text-base font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
            <Button variant="outline" size="sm" onClick={() => loadDashboard()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            {/* Primary KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Published Posts
                  </span>
                  <FiCheckCircle className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.publishedCount}
                </p>
                <p className="text-xs text-ink-muted">
                  {isLoading
                    ? "Loading..."
                    : `${summary.authorPublishedCount} by you · ${summary.totalAuthors} ${
                        summary.totalAuthors === 1 ? "author" : "authors"
                      }`}
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Your Drafts
                  </span>
                  <FiFileText className="h-4 w-4 text-amber-500" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.draftsCount}
                </p>
                <p className="text-xs text-ink-muted">
                  Private unpublished drafts
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Total Views
                  </span>
                  <FiEye className="h-4 w-4 text-brand" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.totalViews}
                </p>
                <p className="text-xs text-ink-muted">
                  Across published posts
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Total Likes
                  </span>
                  <FiHeart className="h-4 w-4 text-rose-500" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.totalLikes}
                </p>
                <p className="text-xs text-ink-muted">
                  Reader appreciation
                </p>
              </div>

              <div className="editorial-card p-5 space-y-2 col-span-2 md:col-span-1">
                <div className="flex items-center justify-between text-ink-muted">
                  <span className="text-xs font-medium uppercase tracking-wider">
                    Total Comments
                  </span>
                  <FiMessageSquare className="h-4 w-4 text-brand" />
                </div>
                <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                  {isLoading ? "—" : summary.totalComments}
                </p>
                <p className="text-xs text-ink-muted">
                  Community discussions
                </p>
              </div>
            </div>

            {/* Author Workspace Quick Banner */}
            <div className="editorial-card p-5 sm:p-6 bg-subtle/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                  Your Creator Snapshot
                </p>
                <p className="text-sm text-ink-secondary">
                  You have{" "}
                  <span className="font-semibold text-ink">
                    {summary.authorTotalPosts}
                  </span>{" "}
                  {summary.authorTotalPosts === 1 ? "article" : "articles"} (
                  {summary.authorPublishedCount} published,{" "}
                  {summary.authorDraftsCount} drafts). Open your Author
                  Workspace to inspect per-post performance and manage reader
                  comments.
                </p>
              </div>
              <Link to="/workspace" className="shrink-0">
                <Button variant="secondary" size="sm">
                  Open Author Workspace
                  <FiArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>

            {/* Recent Posts + Recent User Engagement */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Recent Blog Posts & Publishing Status */}
              <section className="lg:col-span-7 editorial-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
                  <div className="flex items-center gap-2">
                    <FiBookOpen className="h-4 w-4 text-brand" />
                    <h2 className="font-serif text-xl font-bold text-ink">
                      Recent Posts &amp; Status
                    </h2>
                  </div>
                  <Link
                    to="/all-posts"
                    className="text-xs font-semibold text-brand hover:underline underline-offset-4"
                  >
                    View archive
                  </Link>
                </div>

                {isLoading ? (
                  <div className="space-y-3">
                    <SkeletonBox className="h-16 w-full" />
                    <SkeletonBox className="h-16 w-full" />
                    <SkeletonBox className="h-16 w-full" />
                  </div>
                ) : recentPosts.length === 0 ? (
                  <EmptyState
                    icon={<FiBookOpen className="h-5 w-5" />}
                    title="No posts yet"
                    description="Publish your first article to start tracking views, likes, and comments."
                    action={
                      <Button size="sm" onClick={() => navigate("/add-post")}>
                        Write a story
                      </Button>
                    }
                  />
                ) : (
                  <div className="divide-y divide-line">
                    {recentPosts.map((post) => (
                      <div
                        key={post.$id}
                        className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {post.featuredImage ? (
                            <img
                              src={storageService.getFileView(post.featuredImage)}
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
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                              <span>{post.userName}</span>
                              <span>·</span>
                              <span>{formatPostDate(post.$createdAt)}</span>
                              <span>·</span>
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
                            </div>
                          </div>
                        </div>

                        <div className="hidden sm:flex items-center gap-3 text-xs text-ink-muted shrink-0 tabular-nums">
                          <span
                            className="inline-flex items-center gap-1"
                            title="Views"
                          >
                            <FiEye className="h-3.5 w-3.5" />
                            {post.viewsCount}
                          </span>
                          <span
                            className="inline-flex items-center gap-1"
                            title="Likes"
                          >
                            <FiHeart className="h-3.5 w-3.5" />
                            {post.likesCount}
                          </span>
                          <span
                            className="inline-flex items-center gap-1"
                            title="Comments"
                          >
                            <FiMessageSquare className="h-3.5 w-3.5" />
                            {post.commentsCount}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Recent User Engagement & Activity */}
              <section className="lg:col-span-5 editorial-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
                  <div className="flex items-center gap-2">
                    <FiActivity className="h-4 w-4 text-brand" />
                    <h2 className="font-serif text-xl font-bold text-ink">
                      Recent Engagement
                    </h2>
                  </div>
                  <Badge variant="neutral">{recentActivity.length}</Badge>
                </div>

                {isLoading ? (
                  <div className="space-y-3">
                    <SkeletonBox className="h-14 w-full" />
                    <SkeletonBox className="h-14 w-full" />
                    <SkeletonBox className="h-14 w-full" />
                  </div>
                ) : (
                  <ActivityFeed
                    activities={recentActivity}
                    showOwnBadge
                    emptyTitle="No engagement activity yet"
                    emptyDescription="Likes and comments from readers will stream here in real time."
                  />
                )}
              </section>
            </div>

            {/* Top Performing Posts & Category Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Top Performing Posts */}
              <section className="lg:col-span-6 editorial-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
                  <div className="flex items-center gap-2">
                    <FiTrendingUp className="h-4 w-4 text-brand" />
                    <h2 className="font-serif text-xl font-bold text-ink">
                      Top Performing Articles
                    </h2>
                  </div>
                  <span className="text-xs text-ink-muted">
                    By views, likes &amp; comments
                  </span>
                </div>

                {isLoading ? (
                  <div className="space-y-3">
                    <SkeletonBox className="h-14 w-full" />
                    <SkeletonBox className="h-14 w-full" />
                  </div>
                ) : topPosts.length === 0 ? (
                  <EmptyState
                    icon={<FiBarChart2 className="h-5 w-5" />}
                    title="No published articles yet"
                    description="Published stories ranked by reader engagement will appear here."
                  />
                ) : (
                  <div className="divide-y divide-line">
                    {topPosts.map((post, idx) => (
                      <div
                        key={post.$id}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-serif text-lg font-bold text-ink-muted w-6 shrink-0">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <Link
                              to={`/post/${post.$id}`}
                              className="font-medium text-sm text-ink hover:text-brand transition-colors line-clamp-1"
                            >
                              {post.title}
                            </Link>
                            <p className="text-xs text-ink-muted truncate">
                              {post.userName} · {post.category}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-ink-secondary shrink-0 tabular-nums">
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
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Category Breakdown */}
              <section className="lg:col-span-6 editorial-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-line">
                  <div className="flex items-center gap-2">
                    <FiLayers className="h-4 w-4 text-brand" />
                    <h2 className="font-serif text-xl font-bold text-ink">
                      Topic Distribution
                    </h2>
                  </div>
                  <span className="text-xs text-ink-muted">
                    {categoryBreakdown.length}{" "}
                    {categoryBreakdown.length === 1 ? "category" : "categories"}
                  </span>
                </div>

                {isLoading ? (
                  <div className="space-y-3">
                    <SkeletonBox className="h-10 w-full" />
                    <SkeletonBox className="h-10 w-full" />
                    <SkeletonBox className="h-10 w-full" />
                  </div>
                ) : categoryBreakdown.length === 0 ? (
                  <EmptyState
                    icon={<FiLayers className="h-5 w-5" />}
                    title="No category data"
                    description="Category insights appear once articles are published."
                  />
                ) : (
                  <div className="space-y-4">
                    {categoryBreakdown.map((cat) => {
                      const pct = Math.round(
                        (cat.postsCount / maxCategoryPosts) * 100
                      );
                      return (
                        <div key={cat.category} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-ink">
                              {cat.category}
                            </span>
                            <div className="flex items-center gap-3 text-ink-muted tabular-nums">
                              <span>
                                {cat.postsCount}{" "}
                                {cat.postsCount === 1 ? "post" : "posts"}
                              </span>
                              <span>·</span>
                              <span>{cat.viewsCount} views</span>
                              <span>·</span>
                              <span>{cat.likesCount} likes</span>
                              <span>·</span>
                              <span>{cat.commentsCount} comments</span>
                            </div>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                            <div
                              className="h-full rounded-full bg-brand transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </Container>
    </div>
  );
}
