import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCheck,
  FiClock,
  FiEdit2,
  FiEye,
  FiHeadphones,
  FiMessageSquare,
  FiPause,
  FiPlay,
  FiShare2,
  FiSquare,
  FiTrash2,
} from "react-icons/fi";
import parse from "html-react-parser";
import databaseService from "../appwrite/dataBase";
import storageService from "../appwrite/storage";
import engagementService from "../services/engagementService";
import useReadingProgress from "../hooks/useReadingProgress";
import useTextToSpeech from "../hooks/useTextToSpeech";
import {
  formatPostDate,
  getAuthorInitials,
  getPostTags,
  getPostText,
  getReadingMinutes,
} from "../utils/postUtils";
import {
  Badge,
  Button,
  CommentSection,
  Container,
  LikeButton,
  Modal,
  PostCard,
  PostDetailSkeleton,
  ScrollToTopButton,
} from "../components";

export default function Post() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [relatedPosts, setRelatedPosts] = useState([]);
  const [relatedSummaries, setRelatedSummaries] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  const [engagement, setEngagement] = useState({
    likesCount: 0,
    commentsCount: 0,
    viewsCount: 0,
    likedByCurrentUser: false,
    comments: [],
  });
  const [engagementLoading, setEngagementLoading] = useState(true);
  const [engagementError, setEngagementError] = useState("");
  const viewedPostRef = useRef(null);

  const userData = useSelector((state) => state.auth.userData);
  const isAuthor = post && userData ? post.userId === userData.$id : false;

  const { articleRef, progress, completed } = useReadingProgress({
    postId: post?.$id,
    userId: userData?.$id,
    contentReady: Boolean(post),
  });

  const speech = useTextToSpeech(post ? getPostText(post.content) : "");

  useEffect(() => {
    if (!slug) {
      navigate("/");
      return;
    }

    setIsLoading(true);
    setError(null);

    databaseService
      .getPost(slug)
      .then((fetchedPost) => {
        if (fetchedPost) {
          setPost(fetchedPost);
        } else {
          navigate("/");
        }
      })
      .catch((err) => {
        console.error("Error fetching post:", err);
        setError("Failed to load post. Please try again.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [slug, navigate]);

  const loadEngagement = useCallback(async (postId) => {
    if (!postId) return;
    setEngagementLoading(true);
    setEngagementError("");
    try {
      const data = await engagementService.getPostEngagement(postId);
      setEngagement({
        likesCount: data.likesCount ?? 0,
        commentsCount: data.commentsCount ?? 0,
        viewsCount: data.viewsCount ?? 0,
        likedByCurrentUser: Boolean(data.likedByCurrentUser),
        comments: Array.isArray(data.comments) ? data.comments : [],
      });
    } catch (err) {
      setEngagementError(err?.message || "Failed to load likes and comments.");
    } finally {
      setEngagementLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!post?.$id) return;
    loadEngagement(post.$id);
  }, [post?.$id, userData?.$id, loadEngagement]);

  useEffect(() => {
    if (!post?.$id || post.status === "inactive") return;
    if (viewedPostRef.current === post.$id) return;
    viewedPostRef.current = post.$id;

    engagementService
      .recordView(post.$id)
      .then((res) => {
        if (typeof res?.viewsCount === "number") {
          setEngagement((prev) => ({
            ...prev,
            viewsCount: res.viewsCount,
          }));
        }
      })
      .catch(() => {});
  }, [post?.$id, post?.status]);

  useEffect(() => {
    if (!post) return;
    databaseService
      .getPosts()
      .then((response) => {
        const docs = response?.documents || [];
        const others = docs.filter((item) => item.$id !== post.$id);
        const sameCategory = others.filter(
          (item) => item.category && item.category === post.category
        );
        const fallback = others.filter(
          (item) => item.category !== post.category
        );
        const selected = [...sameCategory, ...fallback].slice(0, 3);
        setRelatedPosts(selected);
        if (selected.length > 0) {
          engagementService
            .getEngagementSummaries(selected.map((p) => p.$id))
            .then((res) => setRelatedSummaries(res?.summaries || {}))
            .catch(() => setRelatedSummaries({}));
        }
      })
      .catch(() => setRelatedPosts([]));
  }, [post]);

  const deletePost = () => {
    setIsDeleting(true);

    databaseService
      .deletePost(post.$id)
      .then((status) => {
        if (status) {
          storageService.deleteFile(post.featuredImage);
          engagementService.cleanupPostEngagement(post.$id).catch(() => {});
          toast.success("Post deleted successfully!");
          setDeleteModalOpen(false);
          navigate("/");
        } else {
          toast.error("Failed to delete the post. Please try again.", {
            position: "top-right",
            autoClose: 3000,
          });
        }
      })
      .catch((err) => {
        toast.error("An error occurred while deleting the post.", {
          position: "top-right",
          autoClose: 3000,
        });
        console.error("Error deleting post:", err);
      })
      .finally(() => {
        setIsDeleting(false);
      });
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: post?.title, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        toast.success("Article link copied to clipboard");
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // User cancelled native share
    }
  };

  if (isLoading) {
    return <PostDetailSkeleton />;
  }

  if (error && !post) {
    return (
      <Container className="py-16">
        <div
          role="alert"
          className="editorial-card mx-auto max-w-lg p-8 text-center space-y-4"
        >
          <FiAlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <p className="text-base font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
          <Button variant="outline" onClick={() => navigate("/")}>
            Back to Home
          </Button>
        </div>
      </Container>
    );
  }

  if (!post) return null;

  const tags = getPostTags(post);
  const readingMinutes = getReadingMinutes(post.content);

  return (
    <article className="w-full pb-16">
      {/* Reading Progress Bar */}
      <div
        className="fixed left-0 right-0 top-0 z-[60] h-[3px] bg-transparent"
        aria-label={`Reading progress: ${progress}%`}
      >
        <div
          className="h-full bg-brand transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Article Header */}
      <header className="pt-8 sm:pt-12 pb-8">
        <Container className="max-w-4xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/all-posts"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink transition-colors"
            >
              <FiArrowLeft className="h-4 w-4" />
              All articles
            </Link>

            <div className="flex items-center gap-2">
              {post.status === "inactive" && (
                <Badge variant="warning" dot>
                  Draft
                </Badge>
              )}
              {post.category && (
                <Link to="/" state={{ data: post.category }}>
                  <Badge variant="brand" className="hover:opacity-85">
                    {post.category}
                  </Badge>
                </Link>
              )}
            </div>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.14]">
            {post.title}
          </h1>

          {/* Author & Metadata Bar */}
          <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-line">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand text-sm font-semibold">
                {getAuthorInitials(post.userName)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink">
                    {post.userName || "Anonymous"}
                  </span>
                  {isAuthor && <Badge variant="neutral">Author</Badge>}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
                  <span>{formatPostDate(post.$createdAt)}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <FiClock className="h-3.5 w-3.5" />
                    {readingMinutes} min read
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <FiEye className="h-3.5 w-3.5" />
                    {engagement.viewsCount} {engagement.viewsCount === 1 ? "view" : "views"}
                  </span>
                  <span>·</span>
                  <span className="text-brand font-medium">
                    {progress}% read{completed ? " · Completed" : ""}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <LikeButton
                postId={post.$id}
                liked={engagement.likedByCurrentUser}
                likesCount={engagement.likesCount}
                isDraft={post.status === "inactive"}
                onToggle={({ liked, likesCount }) =>
                  setEngagement((prev) => ({
                    ...prev,
                    likedByCurrentUser: liked,
                    likesCount,
                  }))
                }
              />

              <a
                href="#comments-section"
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink hover:bg-subtle transition-colors"
                aria-label={`${engagement.commentsCount} comments`}
              >
                <FiMessageSquare className="h-3.5 w-3.5" />
                <span className="tabular-nums font-semibold">
                  {engagement.commentsCount}
                </span>
              </a>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleShare}
              >
                {copied ? (
                  <>
                    <FiCheck className="h-3.5 w-3.5 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <FiShare2 className="h-3.5 w-3.5" />
                    Share
                  </>
                )}
              </Button>

              {isAuthor && (
                <>
                  <Link to={`/edit-post/${post.$id}`}>
                    <Button type="button" variant="secondary" size="sm">
                      <FiEdit2 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteModalOpen(true)}
                    className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </>
              )}
            </div>
          </div>
        </Container>
      </header>

      {/* Featured Image */}
      {post.featuredImage && (
        <Container className="max-w-4xl mb-8">
          <div className="overflow-hidden rounded-2xl border border-line bg-subtle shadow-card">
            <img
              src={storageService.getFileView(post.featuredImage)}
              alt={post.title}
              className="w-full max-h-[520px] object-cover"
            />
          </div>
        </Container>
      )}

      {/* Text-to-Speech Audio Player */}
      <Container className="max-w-3xl mb-10">
        <div className="editorial-card p-4 sm:p-5 bg-surface">
          {!speech.supported ? (
            <p className="text-sm text-ink-secondary flex items-center gap-2">
              <FiHeadphones className="h-4 w-4 text-ink-muted" />
              Text-to-speech is not available in this browser.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <FiHeadphones className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Listen to article
                    </p>
                    <p
                      className="text-xs text-ink-muted capitalize"
                      aria-live="polite"
                    >
                      {speech.status === "idle" ? "Ready" : speech.status}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={speech.play}
                  >
                    <FiPlay className="h-3.5 w-3.5" />
                    Play
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={speech.pause}
                  >
                    <FiPause className="h-3.5 w-3.5" />
                    Pause
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={speech.stop}
                  >
                    <FiSquare className="h-3.5 w-3.5" />
                    Stop
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-line text-xs text-ink-secondary">
                <label className="inline-flex items-center gap-2">
                  <span className="font-medium text-ink-muted">Speed</span>
                  <select
                    value={speech.rate}
                    onChange={(event) =>
                      speech.setRate(Number(event.target.value))
                    }
                    className="rounded-lg border border-line bg-canvas px-2.5 py-1 text-xs text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="0.75">0.75x</option>
                    <option value="1">1x</option>
                    <option value="1.25">1.25x</option>
                    <option value="1.5">1.5x</option>
                    <option value="2">2x</option>
                  </select>
                </label>

                {speech.voices.length > 0 && (
                  <label className="inline-flex items-center gap-2 min-w-0">
                    <span className="font-medium text-ink-muted">Voice</span>
                    <select
                      value={speech.voiceName}
                      onChange={(event) =>
                        speech.setVoiceName(event.target.value)
                      }
                      className="max-w-[220px] truncate rounded-lg border border-line bg-canvas px-2.5 py-1 text-xs text-ink focus:border-brand focus:outline-none"
                    >
                      {speech.voices.map((voice) => (
                        <option
                          key={`${voice.name}-${voice.lang}`}
                          value={voice.name}
                        >
                          {voice.name} ({voice.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </div>
          )}
        </div>
      </Container>

      {/* Main Long-Form Editorial Content */}
      <Container className="max-w-3xl">
        <div ref={articleRef} className="editorial-prose">
          {parse(post.content)}
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="mt-10 pt-6 border-t border-line flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted mr-1">
              Tags:
            </span>
            {tags.map((tag) => (
              <Badge key={tag} variant="neutral">
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Engagement Action Bar */}
        <div className="mt-10 pt-6 border-t border-line flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <LikeButton
              size="md"
              postId={post.$id}
              liked={engagement.likedByCurrentUser}
              likesCount={engagement.likesCount}
              isDraft={post.status === "inactive"}
              onToggle={({ liked, likesCount }) =>
                setEngagement((prev) => ({
                  ...prev,
                  likedByCurrentUser: liked,
                  likesCount,
                }))
              }
            />
            <a
              href="#comments-section"
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-ink-secondary hover:border-line-strong hover:text-ink hover:bg-subtle transition-colors"
            >
              <FiMessageSquare className="h-4 w-4" />
              <span className="tabular-nums font-semibold">
                {engagement.commentsCount}
              </span>
              <span>{engagement.commentsCount === 1 ? "Comment" : "Comments"}</span>
            </a>
          </div>

          <div className="flex items-center gap-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <FiEye className="h-4 w-4" />
              {engagement.viewsCount} {engagement.viewsCount === 1 ? "view" : "views"}
            </span>
          </div>
        </div>

        {/* Author Attribution Card */}
        <div className="mt-8 editorial-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-subtle/40">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand text-base font-semibold">
              {getAuthorInitials(post.userName)}
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider font-semibold text-ink-muted">
                Written by
              </p>
              <p className="text-base font-semibold text-ink">
                {post.userName || "Anonymous"}
              </p>
              <p className="text-xs text-ink-secondary">
                Published on {formatPostDate(post.$createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleShare}>
              <FiShare2 className="h-3.5 w-3.5" />
              Share article
            </Button>
            {isAuthor && (
              <Link to={`/edit-post/${post.$id}`}>
                <Button size="sm">
                  <FiEdit2 className="h-3.5 w-3.5" />
                  Edit post
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Comment Section */}
        <CommentSection
          postId={post.$id}
          postAuthorId={post.userId}
          isDraft={post.status === "inactive"}
          comments={engagement.comments}
          commentsCount={engagement.commentsCount}
          isLoading={engagementLoading}
          error={engagementError}
          onRetry={() => loadEngagement(post.$id)}
          onCommentsChange={(nextComments, nextCount) =>
            setEngagement((prev) => ({
              ...prev,
              comments: nextComments,
              commentsCount: nextCount,
            }))
          }
        />
      </Container>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-line">
          <Container className="max-w-6xl space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                More from Catalyst
              </h2>
              <Link
                to="/all-posts"
                className="text-sm font-medium text-brand hover:underline underline-offset-4"
              >
                Explore all
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((item) => {
                const stats = relatedSummaries[item.$id];
                return (
                  <PostCard
                    key={item.$id}
                    {...item}
                    likesCount={stats?.likesCount}
                    commentsCount={stats?.commentsCount}
                    viewsCount={stats?.viewsCount}
                  />
                );
              })}
            </div>
          </Container>
        </section>
      )}

      {/* Floating Scroll to Top Button */}
      <ScrollToTopButton />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete article?"
        description={`Are you sure you want to delete "${post.title}"? This action permanently removes the article and its cover image and cannot be undone.`}
        confirmLabel={isDeleting ? "Deleting..." : "Delete article"}
        confirmVariant="danger"
        onConfirm={deletePost}
        loading={isDeleting}
      />
    </article>
  );
}
