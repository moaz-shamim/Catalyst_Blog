import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  FiBookOpen,
  FiCheckCircle,
  FiClock,
  FiEdit2,
  FiEdit3,
  FiEye,
  FiFileText,
  FiSearch,
  FiTrash2,
} from "react-icons/fi";
import databaseService from "../appwrite/dataBase";
import storageService from "../appwrite/storage";
import {
  formatPostDate,
  getAuthorInitials,
  getReadingMinutes,
} from "../utils/postUtils";
import {
  Badge,
  Button,
  Container,
  EmptyState,
  Modal,
  SkeletonBox,
} from "../components";

export default function Dashboard() {
  const navigate = useNavigate();
  const userData = useSelector((state) => state.auth.userData);

  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [postToDelete, setPostToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    databaseService
      .getPosts([])
      .then((response) => {
        const docs = response?.documents || [];
        const authored = userData?.$id
          ? docs.filter((doc) => doc.userId === userData.$id)
          : [];
        authored.sort(
          (a, b) => new Date(b.$createdAt) - new Date(a.$createdAt)
        );
        setPosts(authored);
      })
      .catch(() => {
        toast.error("Failed to load your articles.");
        setPosts([]);
      })
      .finally(() => setIsLoading(false));
  }, [userData?.$id]);

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.status !== "inactive").length;
    const drafts = posts.filter((p) => p.status === "inactive").length;
    const totalMinutes = posts.reduce(
      (sum, p) => sum + getReadingMinutes(p.content),
      0
    );
    return { total: posts.length, published, drafts, totalMinutes };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return posts.filter((post) => {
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
  }, [posts, statusFilter, query]);

  const confirmDelete = () => {
    if (!postToDelete) return;
    setIsDeleting(true);

    databaseService
      .deletePost(postToDelete.$id)
      .then((status) => {
        if (status) {
          if (postToDelete.featuredImage) {
            storageService.deleteFile(postToDelete.featuredImage);
          }
          setPosts((prev) => prev.filter((p) => p.$id !== postToDelete.$id));
          toast.success("Post deleted successfully!");
          setPostToDelete(null);
        } else {
          toast.error("Failed to delete the post. Please try again.");
        }
      })
      .catch(() => {
        toast.error("An error occurred while deleting the post.");
      })
      .finally(() => setIsDeleting(false));
  };

  return (
    <div className="w-full py-10 sm:py-12">
      <Container className="space-y-8">
        {/* Profile & Workspace Header */}
        <div className="editorial-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand text-lg font-bold">
              {getAuthorInitials(userData?.name)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink truncate">
                  {userData?.name || "Creator"}&apos;s Workspace
                </h1>
              </div>
              <p className="text-sm text-ink-secondary truncate mt-0.5">
                {userData?.email || "Manage your published stories and drafts"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button variant="outline" onClick={() => navigate("/all-posts")}>
              Explore Feed
            </Button>
            <Button onClick={() => navigate("/add-post")}>
              <FiEdit3 className="h-4 w-4" />
              New Article
            </Button>
          </div>
        </div>

        {/* Analytics Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="editorial-card p-5 space-y-2">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-xs font-medium uppercase tracking-wider">
                Total Stories
              </span>
              <FiBookOpen className="h-4 w-4 text-brand" />
            </div>
            <p className="font-serif text-3xl font-bold text-ink">
              {isLoading ? "—" : stats.total}
            </p>
          </div>

          <div className="editorial-card p-5 space-y-2">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-xs font-medium uppercase tracking-wider">
                Published
              </span>
              <FiCheckCircle className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="font-serif text-3xl font-bold text-ink">
              {isLoading ? "—" : stats.published}
            </p>
          </div>

          <div className="editorial-card p-5 space-y-2">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-xs font-medium uppercase tracking-wider">
                Drafts
              </span>
              <FiFileText className="h-4 w-4 text-amber-500" />
            </div>
            <p className="font-serif text-3xl font-bold text-ink">
              {isLoading ? "—" : stats.drafts}
            </p>
          </div>

          <div className="editorial-card p-5 space-y-2">
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-xs font-medium uppercase tracking-wider">
                Reading Volume
              </span>
              <FiClock className="h-4 w-4 text-brand" />
            </div>
            <p className="font-serif text-3xl font-bold text-ink">
              {isLoading ? "—" : `${stats.totalMinutes}m`}
            </p>
          </div>
        </div>

        {/* Management Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex rounded-xl border border-line bg-surface p-1 self-start">
            {[
              { id: "all", label: `All (${stats.total})` },
              { id: "active", label: `Published (${stats.published})` },
              { id: "inactive", label: `Drafts (${stats.drafts})` },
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

          <div className="relative w-full sm:w-72">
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

        {/* Articles Table / List */}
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
                ? "Start drafting your first article on Catalyst and share your ideas with readers."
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
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Published</th>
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
                              <p className="text-xs text-ink-muted mt-0.5">
                                {getReadingMinutes(post.content)} min read
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <Badge variant="neutral">
                            {post.category || "General"}
                          </Badge>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <Badge
                            variant={
                              post.status === "inactive" ? "warning" : "success"
                            }
                            dot
                          >
                            {post.status === "inactive" ? "Draft" : "Published"}
                          </Badge>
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
                        <Badge
                          variant={
                            post.status === "inactive" ? "warning" : "success"
                          }
                          dot
                        >
                          {post.status === "inactive" ? "Draft" : "Published"}
                        </Badge>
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
                    <Badge variant="neutral">
                      {post.category || "General"}
                    </Badge>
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
      </Container>

      <Modal
        isOpen={Boolean(postToDelete)}
        onClose={() => setPostToDelete(null)}
        title="Delete article?"
        description={`Are you sure you want to delete "${postToDelete?.title}"? This permanently removes the article and its cover image.`}
        confirmLabel={isDeleting ? "Deleting..." : "Delete article"}
        confirmVariant="danger"
        onConfirm={confirmDelete}
        loading={isDeleting}
      />
    </div>
  );
}
