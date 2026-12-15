import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  FiAlertCircle,
  FiCheck,
  FiEdit2,
  FiMessageSquare,
  FiSend,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { toast } from "react-toastify";
import engagementService from "../../services/engagementService";
import {
  formatDateTime,
  formatRelativeTime,
  getAuthorInitials,
} from "../../utils/postUtils";
import Badge from "../ui/Badge";
import Button from "../Button";
import EmptyState from "../ui/EmptyState";
import Modal from "../ui/Modal";
import { SkeletonBox } from "../ui/Skeleton";

const MAX_COMMENT_LENGTH = 2000;

export default function CommentSection({
  postId,
  postAuthorId,
  isDraft = false,
  comments = [],
  commentsCount = 0,
  isLoading = false,
  error = "",
  onRetry,
  onCommentsChange,
}) {
  const userData = useSelector((state) => state.auth.userData);

  const [newComment, setNewComment] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [commentToDelete, setCommentToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleCreateComment = async (e) => {
    e?.preventDefault();
    if (!userData) {
      toast.info("Please sign in to post a comment.");
      return;
    }

    const trimmed = newComment.trim();
    if (!trimmed) {
      setFormError("Please write a comment before submitting.");
      return;
    }
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setFormError(`Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`);
      return;
    }

    setFormError("");
    setIsSubmitting(true);
    try {
      const result = await engagementService.addComment(postId, trimmed);
      const nextComments = [result.comment, ...comments];
      const nextCount = result.commentsCount ?? nextComments.length;
      onCommentsChange?.(nextComments, nextCount);
      setNewComment("");
      toast.success("Comment posted");
    } catch (err) {
      const message = err?.message || "Failed to post comment.";
      setFormError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditing = (comment) => {
    setEditingId(comment.id);
    setEditText(comment.content);
    setEditError("");
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditText("");
    setEditError("");
  };

  const handleSaveEdit = async (commentId) => {
    const trimmed = editText.trim();
    if (!trimmed) {
      setEditError("Comment cannot be empty.");
      return;
    }
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setEditError(`Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`);
      return;
    }

    setEditError("");
    setIsSavingEdit(true);
    try {
      const result = await engagementService.updateComment(commentId, trimmed);
      const updated = result.comment;
      const nextComments = comments.map((item) =>
        item.id === commentId ? updated : item
      );
      onCommentsChange?.(nextComments, commentsCount);
      cancelEditing();
      toast.success("Comment updated");
    } catch (err) {
      const message = err?.message || "Failed to update comment.";
      setEditError(message);
      toast.error(message);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const confirmDelete = async () => {
    if (!commentToDelete) return;
    setIsDeleting(true);
    try {
      const result = await engagementService.deleteComment(commentToDelete.id);
      const nextComments = comments.filter(
        (item) => item.id !== commentToDelete.id
      );
      const nextCount = result?.commentsCount ?? nextComments.length;
      onCommentsChange?.(nextComments, nextCount);
      setCommentToDelete(null);
      toast.success("Comment deleted");
    } catch (err) {
      toast.error(err?.message || "Failed to delete comment.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <section
      id="comments-section"
      aria-labelledby="comments-heading"
      className="mt-12 pt-10 border-t border-line space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <FiMessageSquare className="h-4 w-4" />
          </div>
          <div>
            <h2
              id="comments-heading"
              className="font-serif text-2xl font-bold tracking-tight text-ink flex items-center gap-2.5"
            >
              <span>Discussion</span>
              <Badge variant="neutral" className="font-sans">
                {commentsCount}
              </Badge>
            </h2>
            <p className="text-xs text-ink-muted">
              Share feedback, questions, or thoughts with the author and readers.
            </p>
          </div>
        </div>
      </div>

      {/* Add Comment Form / Auth Prompt */}
      {isDraft ? (
        <div className="editorial-card p-5 bg-subtle/40 text-sm text-ink-secondary">
          Comments are disabled while this article is in draft mode. Publish the
          article to open reader discussion.
        </div>
      ) : userData ? (
        <form
          onSubmit={handleCreateComment}
          className="editorial-card p-5 space-y-3"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand text-xs font-semibold">
              {getAuthorInitials(userData.name)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink truncate">
                {userData.name}
              </p>
              <p className="text-xs text-ink-muted truncate">
                Commenting as {userData.email || "verified member"}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="new-comment-input" className="sr-only">
              Write a comment
            </label>
            <textarea
              id="new-comment-input"
              rows={3}
              value={newComment}
              onChange={(e) => {
                setNewComment(e.target.value);
                if (formError) setFormError("");
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  handleCreateComment(e);
                }
              }}
              maxLength={MAX_COMMENT_LENGTH}
              placeholder="Write a thoughtful comment..."
              className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors resize-y"
            />
            {formError && (
              <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-ink-muted tabular-nums">
              {newComment.length}/{MAX_COMMENT_LENGTH} · Ctrl+Enter to post
            </span>
            <Button
              type="submit"
              size="sm"
              loading={isSubmitting}
              disabled={isSubmitting || !newComment.trim()}
            >
              <FiSend className="h-3.5 w-3.5" />
              {isSubmitting ? "Posting..." : "Post comment"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="editorial-card p-6 bg-subtle/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-ink">
              Join the conversation
            </p>
            <p className="text-xs text-ink-secondary mt-0.5">
              Sign in or create a Catalyst account to share your perspective.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/login">
              <Button variant="outline" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/signup">
              <Button size="sm">Create account</Button>
            </Link>
          </div>
        </div>
      )}

      {/* Comments List */}
      {isLoading ? (
        <div className="space-y-3">
          <SkeletonBox className="h-24 w-full" />
          <SkeletonBox className="h-24 w-full" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="editorial-card p-6 text-center flex flex-col items-center gap-3"
        >
          <FiAlertCircle className="h-7 w-7 text-rose-500" />
          <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      ) : comments.length === 0 ? (
        <EmptyState
          icon={<FiMessageSquare className="h-5 w-5" />}
          title="No comments yet"
          description="Be the first reader to leave a comment on this story."
        />
      ) : (
        <div className="space-y-3.5">
          {comments.map((comment) => {
            const isCommentOwner = Boolean(
              userData && comment.userId === userData.$id
            );
            const isPostAuthor = Boolean(
              userData && postAuthorId && postAuthorId === userData.$id
            );
            const canDelete = isCommentOwner || isPostAuthor;
            const isAuthorBadge = comment.userId === postAuthorId;
            const isEditing = editingId === comment.id;

            return (
              <div
                key={comment.id}
                className="editorial-card p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand text-xs font-semibold">
                      {getAuthorInitials(comment.userName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-ink truncate">
                          {comment.userName}
                        </span>
                        {isAuthorBadge && (
                          <Badge variant="brand">Author</Badge>
                        )}
                        {isCommentOwner && !isAuthorBadge && (
                          <Badge variant="neutral">You</Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                        <time
                          dateTime={comment.createdAt}
                          title={formatDateTime(comment.createdAt)}
                        >
                          {formatDateTime(comment.createdAt)}
                        </time>
                        <span>·</span>
                        <span>{formatRelativeTime(comment.createdAt)}</span>
                        {comment.isEdited && (
                          <>
                            <span>·</span>
                            <span className="italic">Edited</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isEditing && (isCommentOwner || canDelete) && (
                    <div className="flex items-center gap-1 shrink-0">
                      {isCommentOwner && (
                        <button
                          type="button"
                          onClick={() => startEditing(comment)}
                          aria-label="Edit comment"
                          title="Edit comment"
                          className="rounded-lg p-1.5 text-ink-muted hover:text-brand hover:bg-brand-soft transition-colors"
                        >
                          <FiEdit2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setCommentToDelete(comment)}
                          aria-label="Delete comment"
                          title={
                            isPostAuthor && !isCommentOwner
                              ? "Remove comment as post author"
                              : "Delete comment"
                          }
                          className="rounded-lg p-1.5 text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <FiTrash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2.5 pt-1">
                    <textarea
                      rows={3}
                      value={editText}
                      onChange={(e) => {
                        setEditText(e.target.value);
                        if (editError) setEditError("");
                      }}
                      maxLength={MAX_COMMENT_LENGTH}
                      className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
                    />
                    {editError && (
                      <p className="text-xs text-rose-600 dark:text-rose-400">
                        {editError}
                      </p>
                    )}
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={cancelEditing}
                        disabled={isSavingEdit}
                      >
                        <FiX className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        loading={isSavingEdit}
                        onClick={() => handleSaveEdit(comment.id)}
                      >
                        <FiCheck className="h-3.5 w-3.5" />
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-ink-secondary whitespace-pre-wrap break-words">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(commentToDelete)}
        onClose={() => setCommentToDelete(null)}
        title="Delete comment?"
        description="Are you sure you want to permanently remove this comment? This action cannot be undone."
        confirmLabel={isDeleting ? "Deleting..." : "Delete comment"}
        confirmVariant="danger"
        onConfirm={confirmDelete}
        loading={isDeleting}
      />
    </section>
  );
}
