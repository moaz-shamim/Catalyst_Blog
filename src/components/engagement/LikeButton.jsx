import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FiHeart } from "react-icons/fi";
import { toast } from "react-toastify";
import engagementService from "../../services/engagementService";

export default function LikeButton({
  postId,
  liked = false,
  likesCount = 0,
  isDraft = false,
  onToggle,
  size = "sm",
  showLabel = true,
  className = "",
}) {
  const userData = useSelector((state) => state.auth.userData);
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);

  const handleClick = async () => {
    if (!userData) {
      toast.info("Sign in to like articles.", { autoClose: 3000 });
      navigate("/login");
      return;
    }

    if (isDraft) {
      toast.info("Publish this draft before readers can like it.");
      return;
    }

    if (pending || !postId) return;

    const prevLiked = liked;
    const prevCount = likesCount;
    const optimisticLiked = !prevLiked;
    const optimisticCount = Math.max(0, prevCount + (optimisticLiked ? 1 : -1));

    onToggle?.({ liked: optimisticLiked, likesCount: optimisticCount });
    setPending(true);

    try {
      const result = await engagementService.toggleLike(postId);
      onToggle?.({
        liked: Boolean(result.liked),
        likesCount: Number(result.likesCount ?? optimisticCount),
      });
    } catch (error) {
      onToggle?.({ liked: prevLiked, likesCount: prevCount });
      toast.error(error?.message || "Failed to update like. Please try again.");
    } finally {
      setPending(false);
    }
  };

  const sizeClasses =
    size === "md"
      ? "px-4 py-2 text-sm gap-2 rounded-xl"
      : "px-3 py-1.5 text-xs gap-1.5 rounded-lg";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      aria-pressed={liked}
      aria-label={liked ? `Unlike article (${likesCount} likes)` : `Like article (${likesCount} likes)`}
      className={`inline-flex items-center justify-center font-medium border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98] ${sizeClasses} ${
        liked
          ? "border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-400 dark:hover:bg-rose-950/80"
          : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink hover:bg-subtle"
      } ${className}`}
    >
      <FiHeart
        className={`h-4 w-4 transition-transform duration-200 ${
          liked ? "fill-current scale-110" : ""
        }`}
      />
      <span className="tabular-nums font-semibold">{likesCount}</span>
      {showLabel && (
        <span className="hidden xs:inline">
          {likesCount === 1 ? "Like" : "Likes"}
        </span>
      )}
    </button>
  );
}
