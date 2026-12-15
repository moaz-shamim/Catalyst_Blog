import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  FiArrowRight,
  FiBookOpen,
  FiClock,
  FiEdit3,
  FiSearch,
  FiTrendingUp,
} from "react-icons/fi";
import databaseService from "../appwrite/dataBase";
import storageService from "../appwrite/storage";
import engagementService from "../services/engagementService";
import {
  Badge,
  Button,
  Container,
  EmptyState,
  HomeSkeleton,
  PostCard,
} from "../components";
import {
  CATEGORIES,
  formatPostDate,
  getAuthorInitials,
  getPostText,
  getReadingMinutes,
} from "../utils/postUtils";

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [engagementMap, setEngagementMap] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [heroSearch, setHeroSearch] = useState("");
  const userStatus = useSelector((state) => state.auth.status);
  const location = useLocation();
  const navigate = useNavigate();

  const routeCategory = location.state?.data ?? null;
  const [selectedCategory, setSelectedCategory] = useState(routeCategory || "");

  useEffect(() => {
    setSelectedCategory(routeCategory || "");
  }, [routeCategory]);

  useEffect(() => {
    setIsLoading(true);
    databaseService
      .getAllPosts()
      .then((response) => {
        if (response?.documents) {
          setPosts(response.documents);
          const publishedIds = response.documents
            .filter((p) => p.status !== "inactive")
            .map((p) => p.$id);
          if (publishedIds.length > 0) {
            engagementService
              .getEngagementSummaries(publishedIds)
              .then((res) => setEngagementMap(res?.summaries || {}))
              .catch(() => setEngagementMap({}));
          }
        } else {
          setPosts([]);
        }
      })
      .catch((error) => {
        console.error("Error fetching posts:", error);
        setPosts([]);
      })
      .finally(() => setIsLoading(false));
  }, [userStatus]);

  const activePosts = useMemo(() => {
    return [...posts]
      .filter((post) => post.status !== "inactive")
      .sort((a, b) => new Date(b.$createdAt) - new Date(a.$createdAt));
  }, [posts]);

  const availableCategories = useMemo(() => {
    const present = new Set(activePosts.map((p) => p.category).filter(Boolean));
    return CATEGORIES.filter((cat) => present.has(cat));
  }, [activePosts]);

  const filteredPosts = useMemo(() => {
    if (!selectedCategory) return activePosts;
    return activePosts.filter((post) => post.category === selectedCategory);
  }, [activePosts, selectedCategory]);

  const featuredPost = filteredPosts[0] || null;
  const latestPosts = filteredPosts.slice(1);
  const trendingPosts = useMemo(() => activePosts.slice(0, 4), [activePosts]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    navigate("/all-posts", { state: { search: heroSearch.trim() } });
  };

  if (isLoading) {
    return <HomeSkeleton />;
  }

  if (activePosts.length === 0) {
    return (
      <section className="py-16 sm:py-24">
        <Container>
          <div className="editorial-card mx-auto max-w-2xl p-8 sm:p-14 text-center">
            <div className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <FiBookOpen className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-ink">
              {userStatus
                ? "Publish the first story on Catalyst"
                : "Login to Read & Publish Stories"}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-ink-secondary leading-relaxed">
              {userStatus
                ? "Your editorial workspace is ready. Draft an article, add a cover image, and share it with your readers."
                : "Sign in to explore curated articles across web engineering, science, personal finance, and culture—or publish your own."}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              {userStatus ? (
                <Button size="lg" onClick={() => navigate("/add-post")}>
                  <FiEdit3 className="h-4 w-4" />
                  Write your first article
                </Button>
              ) : (
                <>
                  <Button size="lg" onClick={() => navigate("/login")}>
                    Get started
                    <FiArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => navigate("/signup")}
                  >
                    Create account
                  </Button>
                </>
              )}
            </div>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <div className="w-full pb-16">
      {/* Editorial Hero Header */}
      <section className="border-b border-line bg-surface/50 py-10 sm:py-14">
        <Container>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <Badge variant="brand">Catalyst Editorial</Badge>
              <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.12]">
                Ideas, engineering &amp; stories worth your time.
              </h1>
              <p className="text-base sm:text-lg text-ink-secondary leading-relaxed">
                Deep dives, practical guides, and independent perspectives from
                writers across technology, finance, science, and culture.
              </p>
            </div>

            <form
              onSubmit={handleHeroSearch}
              className="flex w-full lg:w-auto lg:min-w-[360px] items-center gap-2"
            >
              <div className="relative flex-1">
                <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search articles, authors, topics..."
                  aria-label="Search articles"
                  className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 transition-colors"
                />
              </div>
              <Button type="submit" size="md">
                Search
              </Button>
            </form>
          </div>

          {/* Topic Navigation Pills */}
          <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium border transition-colors ${
                selectedCategory === ""
                  ? "bg-ink text-canvas border-ink"
                  : "bg-surface text-ink-secondary border-line hover:border-line-strong hover:text-ink"
              }`}
            >
              All Stories
            </button>
            {(availableCategories.length > 0 ? availableCategories : CATEGORIES).map(
              (category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium border transition-colors ${
                    selectedCategory === category
                      ? "bg-ink text-canvas border-ink"
                      : "bg-surface text-ink-secondary border-line hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {category}
                </button>
              )
            )}
          </div>
        </Container>
      </section>

      <Container className="pt-10 sm:pt-12 space-y-14">
        {/* Featured Lead Story */}
        {!featuredPost ? (
          <EmptyState
            icon={<FiBookOpen className="h-5 w-5" />}
            title={`No articles in ${selectedCategory} yet`}
            description="Try browsing another topic or explore the complete archive of published articles."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Button onClick={() => setSelectedCategory("")}>
                  View all stories
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/all-posts")}
                >
                  Explore archive
                </Button>
              </div>
            }
          />
        ) : (
          <section aria-labelledby="featured-heading">
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="featured-heading"
                className="text-xs font-semibold uppercase tracking-widest text-ink-muted"
              >
                {selectedCategory ? `Featured in ${selectedCategory}` : "Featured Story"}
              </h2>
              <Link
                to="/all-posts"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline underline-offset-4"
              >
                View all articles
                <FiArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <Link
              to={`/post/${featuredPost.$id}`}
              className="group editorial-card-interactive overflow-hidden grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[380px] lg:col-span-7 overflow-hidden bg-subtle">
                {featuredPost.featuredImage ? (
                  <img
                    src={storageService.getFileView(featuredPost.featuredImage)}
                    alt={featuredPost.title}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted text-sm">
                    Featured Article
                  </div>
                )}
              </div>

              <div className="p-6 sm:p-8 lg:p-10 lg:col-span-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <Badge variant="brand">
                      {featuredPost.category || "Editorial"}
                    </Badge>
                    <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                      <FiClock className="h-3.5 w-3.5" />
                      {getReadingMinutes(featuredPost.content)} min read
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl sm:text-3xl lg:text-[2rem] font-bold tracking-tight text-ink leading-tight group-hover:text-brand transition-colors">
                    {featuredPost.title}
                  </h3>

                  <p className="mt-4 text-sm sm:text-base text-ink-secondary leading-relaxed line-clamp-4">
                    {getPostText(featuredPost.content)}
                  </p>
                </div>

                <div className="mt-8 pt-5 border-t border-line flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand text-xs font-semibold">
                      {getAuthorInitials(featuredPost.userName)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {featuredPost.userName || "Anonymous"}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {formatPostDate(featuredPost.$createdAt)}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand shrink-0">
                    Read story
                    <FiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </Link>
          </section>
        )}

        {/* Trending Strip (Real Backend Posts) */}
        {trendingPosts.length > 1 && !selectedCategory && (
          <section
            aria-labelledby="trending-heading"
            className="border-y border-line py-10"
          >
            <div className="mb-6 flex items-center gap-2">
              <FiTrendingUp className="h-4 w-4 text-brand" />
              <h2
                id="trending-heading"
                className="text-xs font-semibold uppercase tracking-widest text-ink-muted"
              >
                Recent Highlights
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trendingPosts.map((post, index) => (
                <Link
                  key={post.$id}
                  to={`/post/${post.$id}`}
                  className="group flex items-start gap-4 rounded-xl p-2 -m-2 hover:bg-subtle/60 transition-colors"
                >
                  <span className="font-serif text-2xl font-bold text-line-strong group-hover:text-brand transition-colors select-none">
                    0{index + 1}
                  </span>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-ink-muted">
                      <span className="font-medium text-ink-secondary truncate">
                        {post.userName || "Author"}
                      </span>
                      <span>·</span>
                      <span className="shrink-0">
                        {getReadingMinutes(post.content)}m
                      </span>
                    </div>
                    <h3 className="font-serif text-base font-semibold text-ink leading-snug line-clamp-2 group-hover:text-brand transition-colors">
                      {post.title}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {formatPostDate(post.$createdAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Latest Articles Grid */}
        {latestPosts.length > 0 && (
          <section aria-labelledby="latest-heading">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2
                  id="latest-heading"
                  className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink"
                >
                  {selectedCategory ? `${selectedCategory} Stories` : "Latest Articles"}
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  {latestPosts.length}{" "}
                  {latestPosts.length === 1 ? "more story" : "more stories"} to explore
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/all-posts")}
              >
                Browse archive
                <FiArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {latestPosts.map((post) => {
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
          </section>
        )}

        {/* Bottom Editorial CTA */}
        <section className="editorial-card p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 bg-subtle/40">
          <div className="max-w-xl space-y-2">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              {userStatus
                ? "Have an idea worth sharing?"
                : "Share your perspective on Catalyst"}
            </h2>
            <p className="text-sm sm:text-base text-ink-secondary">
              {userStatus
                ? "Open the distraction-free editor to draft and publish your next story."
                : "Create a free writer account to publish articles, manage drafts, and reach readers."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {userStatus ? (
              <>
                <Button onClick={() => navigate("/add-post")}>
                  <FiEdit3 className="h-4 w-4" />
                  Write a story
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/dashboard")}
                >
                  Open dashboard
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => navigate("/signup")}>
                  Start writing
                  <FiArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/all-posts")}
                >
                  Explore articles
                </Button>
              </>
            )}
          </div>
        </section>
      </Container>
    </div>
  );
}
