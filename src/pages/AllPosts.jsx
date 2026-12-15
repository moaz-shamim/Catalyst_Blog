import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { FiAlertCircle, FiRotateCcw, FiSearch, FiSliders, FiX } from "react-icons/fi";
import databaseService from "../appwrite/dataBase";
import engagementService from "../services/engagementService";
import { filterAndSortPosts } from "../utils/postUtils";
import {
  Badge,
  Button,
  Container,
  EmptyState,
  Pagination,
  PostCard,
  PostCardSkeleton,
  Select,
} from "../components";

const initialFilters = { search: "", category: "", author: "", sort: "newest" };
const POSTS_PER_PAGE = 9;

export default function AllPosts() {
  const location = useLocation();
  const initialQuery = location.state?.search || "";

  const [posts, setPosts] = useState([]);
  const [engagementMap, setEngagementMap] = useState({});
  const [filters, setFilters] = useState({
    ...initialFilters,
    search: initialQuery,
  });
  const [search, setSearch] = useState(initialQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) => ({ ...current, search }));
      setCurrentPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setIsLoading(true);
    setError("");
    databaseService
      .getAllPosts()
      .then((response) => {
        const docs = (response?.documents || []).filter(
          (p) => p.status !== "inactive"
        );
        setPosts(docs);
        if (!response) {
          setError("Unable to load posts. Please try again.");
        } else if (docs.length > 0) {
          engagementService
            .getEngagementSummaries(docs.map((p) => p.$id))
            .then((res) => setEngagementMap(res?.summaries || {}))
            .catch(() => setEngagementMap({}));
        }
      })
      .catch(() => setError("Unable to load posts. Please try again."))
      .finally(() => setIsLoading(false));
  }, []);

  const categories = useMemo(
    () => [...new Set(posts.map((post) => post.category).filter(Boolean))],
    [posts]
  );

  const authors = useMemo(
    () => [
      ...new Set(
        posts.map((post) => post.userName || post.author).filter(Boolean)
      ),
    ],
    [posts]
  );

  const visiblePosts = useMemo(
    () => filterAndSortPosts(posts, filters),
    [posts, filters]
  );

  const totalPages = Math.max(1, Math.ceil(visiblePosts.length / POSTS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPosts = useMemo(() => {
    const start = (safePage - 1) * POSTS_PER_PAGE;
    return visiblePosts.slice(start, start + POSTS_PER_PAGE);
  }, [visiblePosts, safePage]);

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.author || filters.sort !== "newest"
  );

  const reset = () => {
    setSearch("");
    setFilters(initialFilters);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="w-full py-10 sm:py-14">
      <Container className="space-y-8">
        {/* Archive Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-8">
          <div className="space-y-2">
            <Badge variant="brand">Archive</Badge>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              Explore all stories
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary">
              Search across titles, content, authors, categories, and tags.
            </p>
          </div>
          {!isLoading && !error && (
            <div className="text-sm font-medium text-ink-secondary shrink-0">
              Showing{" "}
              <span className="font-semibold text-ink">{visiblePosts.length}</span>{" "}
              {visiblePosts.length === 1 ? "post" : "posts"}
            </div>
          )}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="editorial-card p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <label htmlFor="post-search" className="sr-only">
                Search posts
              </label>
              <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <input
                id="post-search"
                type="search"
                placeholder="Search title, content, author, category, or tags"
                className="w-full rounded-xl border border-line bg-canvas pl-10 pr-10 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-muted hover:text-ink hover:bg-subtle transition-colors"
                >
                  <FiX className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="Category"
                options={[
                  { value: "", label: "All categories" },
                  ...categories.map((c) => ({ value: c, label: c })),
                ]}
                value={filters.category}
                onChange={(event) => {
                  setFilters({ ...filters, category: event.target.value });
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className="md:col-span-2">
              <Select
                aria-label="Author"
                options={[
                  { value: "", label: "All authors" },
                  ...authors.map((a) => ({ value: a, label: a })),
                ]}
                value={filters.author}
                onChange={(event) => {
                  setFilters({ ...filters, author: event.target.value });
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className="md:col-span-3">
              <Select
                aria-label="Sort posts"
                options={[
                  { value: "newest", label: "Newest first" },
                  { value: "oldest", label: "Oldest first" },
                  { value: "titleAsc", label: "A–Z by title" },
                  { value: "titleDesc", label: "Z–A by title" },
                ]}
                value={filters.sort}
                onChange={(event) => {
                  setFilters({ ...filters, sort: event.target.value });
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs">
              <div className="flex flex-wrap items-center gap-2 text-ink-secondary">
                <FiSliders className="h-3.5 w-3.5 text-ink-muted" />
                <span>Active filters:</span>
                {filters.search && (
                  <Badge variant="brand">&ldquo;{filters.search}&rdquo;</Badge>
                )}
                {filters.category && <Badge>{filters.category}</Badge>}
                {filters.author && <Badge>By {filters.author}</Badge>}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={reset}
              >
                <FiRotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </Button>
            </div>
          )}
        </div>

        {/* Content Area */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <PostCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="editorial-card p-8 text-center flex flex-col items-center gap-3 border-rose-200 dark:border-rose-900/50"
          >
            <FiAlertCircle className="h-8 w-8 text-rose-500" />
            <p className="text-base font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.reload()}
            >
              Retry
            </Button>
          </div>
        ) : visiblePosts.length === 0 ? (
          <EmptyState
            icon={<FiSearch className="h-5 w-5" />}
            title="No posts found"
            description="No articles match your current search or filter criteria. Try adjusting your filters or clearing the search box."
            action={
              hasActiveFilters && (
                <Button onClick={reset}>
                  <FiRotateCcw className="h-4 w-4" />
                  Reset filters
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedPosts.map((post) => {
                const stats = engagementMap[post.$id];
                return (
                  <PostCard
                    key={post.$id}
                    {...post}
                    likesCount={stats?.likesCount}
                    commentsCount={stats?.commentsCount}
                    viewsCount={stats?.viewsCount}
                  />
                );
              })}
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </Container>
    </div>
  );
}
