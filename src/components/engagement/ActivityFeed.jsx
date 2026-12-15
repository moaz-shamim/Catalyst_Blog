import { Link } from "react-router-dom";
import { FiActivity, FiHeart, FiMessageSquare } from "react-icons/fi";
import {
  formatDateTime,
  formatRelativeTime,
  getAuthorInitials,
} from "../../utils/postUtils";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";

export default function ActivityFeed({
  activities = [],
  emptyTitle = "No engagement activity yet",
  emptyDescription = "When readers like or comment on articles, activity will appear here.",
  showOwnBadge = false,
}) {
  if (!activities || activities.length === 0) {
    return (
      <EmptyState
        icon={<FiActivity className="h-5 w-5" />}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <div className="divide-y divide-line">
      {activities.map((item) => {
        const isLike = item.type === "like";
        return (
          <div
            key={`${item.type}-${item.id}`}
            className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0"
          >
            <div className="relative shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-brand text-xs font-semibold">
                {getAuthorInitials(item.actorName)}
              </div>
              <span
                className={`absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-surface text-white ${
                  isLike ? "bg-rose-500" : "bg-brand"
                }`}
              >
                {isLike ? (
                  <FiHeart className="h-2.5 w-2.5 fill-current" />
                ) : (
                  <FiMessageSquare className="h-2.5 w-2.5" />
                )}
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <p className="text-sm text-ink-secondary leading-snug">
                  <span className="font-semibold text-ink">
                    {item.actorName}
                  </span>{" "}
                  {isLike ? "liked" : "commented on"}{" "}
                  <Link
                    to={`/post/${item.postId}`}
                    className="font-medium text-ink hover:text-brand underline-offset-4 hover:underline"
                  >
                    {item.postTitle}
                  </Link>
                </p>
                <time
                  dateTime={item.createdAt}
                  title={formatDateTime(item.createdAt)}
                  className="text-[11px] text-ink-muted shrink-0"
                >
                  {formatRelativeTime(item.createdAt)}
                </time>
              </div>

              {item.preview && (
                <p className="text-xs text-ink-secondary bg-subtle/60 border border-line rounded-lg px-3 py-2 line-clamp-2">
                  &ldquo;{item.preview}&rdquo;
                </p>
              )}

              {showOwnBadge && item.isOnOwnPost && (
                <div>
                  <Badge variant="brand">Your post</Badge>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
