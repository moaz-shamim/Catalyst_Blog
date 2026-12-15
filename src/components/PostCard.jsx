import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiClock,
  FiEye,
  FiHeart,
  FiMessageSquare,
} from "react-icons/fi";
import storageService from "../appwrite/storage";
import {
  formatPostDate,
  getAuthorInitials,
  getPostTags,
  getPostText,
  getReadingMinutes,
} from "../utils/postUtils";
import Badge from "./ui/Badge";

export default function PostCard({
  $id,
  title,
  featuredImage,
  content,
  $createdAt,
  userName,
  category,
  status,
  tags,
  tag,
  showStatus = false,
  likesCount,
  commentsCount,
  viewsCount,
}) {
  const [imgError, setImgError] = useState(false);
  const excerpt = getPostText(content);
  const readingMinutes = getReadingMinutes(content);
  const postTags = getPostTags({ tags, tag }).slice(0, 2);
  const hasEngagement = likesCount !== undefined || commentsCount !== undefined || viewsCount !== undefined;

  return (
    <Link
      to={`/post/${$id}`}
      className="group flex h-full flex-col overflow-hidden editorial-card-interactive focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-subtle border-b border-line">
        {featuredImage && !imgError ? (
          <img
            src={storageService.getFileView(featuredImage)}
            alt={title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-subtle text-ink-muted text-xs font-medium">
            Catalyst Editorial
          </div>
        )}
        {showStatus && status && (
          <div className="absolute top-3 right-3">
            <Badge
              variant={status === "active" ? "success" : "warning"}
              dot
              className="backdrop-blur-md bg-surface/90 dark:bg-surface/90"
            >
              {status === "active" ? "Published" : "Draft"}
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-3">
          {category ? (
            <Badge variant="brand">{category}</Badge>
          ) : (
            <Badge variant="neutral">Article</Badge>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
            <FiClock className="h-3.5 w-3.5" />
            {readingMinutes} min read
          </span>
        </div>

        <h3 className="font-serif text-xl font-semibold leading-snug text-ink group-hover:text-brand transition-colors line-clamp-2">
          {title}
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary line-clamp-3 flex-1">
          {excerpt || "Read the full story on Catalyst."}
        </p>

        {postTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {postTags.map((item) => (
              <span
                key={item}
                className="rounded-md bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted"
              >
                #{item}
              </span>
            ))}
          </div>
        )}

        {hasEngagement && (
          <div className="mt-3 flex items-center gap-3 text-[11px] text-ink-muted">
            {viewsCount !== undefined && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <FiEye className="h-3.5 w-3.5" />
                {viewsCount}
              </span>
            )}
            {likesCount !== undefined && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <FiHeart className="h-3.5 w-3.5" />
                {likesCount}
              </span>
            )}
            {commentsCount !== undefined && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <FiMessageSquare className="h-3.5 w-3.5" />
                {commentsCount}
              </span>
            )}
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand text-[11px] font-semibold">
              {getAuthorInitials(userName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink">
                {userName || "Anonymous"}
              </p>
              <p className="text-[11px] text-ink-muted">
                {formatPostDate($createdAt)}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-brand opacity-80 group-hover:opacity-100 transition-opacity shrink-0">
            Read
            <FiArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
