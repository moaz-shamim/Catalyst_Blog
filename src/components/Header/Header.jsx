import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  FiBriefcase,
  FiChevronDown,
  FiEdit3,
  FiGrid,
  FiLogOut,
  FiMenu,
  FiSearch,
  FiUser,
  FiX,
} from "react-icons/fi";
import { toast } from "react-toastify";
import authService from "../../appwrite/authentiation";
import { logout } from "../../slices/authentication/authSlice";
import { CATEGORIES } from "../../utils/postUtils";
import ThemeBtn from "../ThemeBtn";
import Container from "../container/Container";
import DropdownMenu from "../ui/DropdownMenu";
import UserAvatar from "../ui/UserAvatar";
import Button from "../Button";

export default function Header() {
  const authStatus = useSelector((state) => state.auth.status);
  const userData = useSelector((state) => state.auth.userData);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const activeCategory = location.pathname === "/" ? location.state?.data || "" : "";

  const logoutHandler = async () => {
    await authService.logout();
    dispatch(logout());
    toast.success("Signed out successfully");
    setMobileMenuOpen(false);
    navigate("/login?logged_out=1", {
      replace: true,
      state: { loggedOut: true },
    });
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  const navItems = [
    { name: "Home", slug: "/", active: true },
    { name: "Explore", slug: "/all-posts", active: true },
    { name: "Dashboard", slug: "/dashboard", active: authStatus },
    { name: "Workspace", slug: "/workspace", active: authStatus },
  ];

  const handleCategorySelect = (category) => {
    navigate("/", { state: { data: category || null } });
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-canvas/85 backdrop-blur-md">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link
            to="/"
            onClick={() => navigate("/", { state: { data: null } })}
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white dark:text-zinc-950 shadow-xs transition-transform duration-200 group-hover:scale-105">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                viewBox="0 0 32 32"
                className="w-5 h-5"
                aria-hidden="true"
              >
                <path d="M27.912 7.289l-10.324-5.961c-0.455-0.268-1.002-0.425-1.588-0.425s-1.133 0.158-1.604 0.433l0.015-0.008-10.324 5.961c-0.955 0.561-1.586 1.582-1.588 2.75v11.922c0.002 1.168 0.635 2.189 1.574 2.742l0.016 0.008 10.322 5.961c0.455 0.267 1.004 0.425 1.59 0.425 0.584 0 1.131-0.158 1.602-0.433l-0.014 0.008 10.322-5.961c0.955-0.561 1.586-1.582 1.588-2.75v-11.922c-0.002-1.168-0.633-2.189-1.573-2.742z" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-xl font-bold tracking-tight text-ink leading-none">
                Catalyst
              </span>
              <span className="hidden sm:inline-block text-[10px] font-medium uppercase tracking-widest text-ink-muted mt-0.5">
                Editorial
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-1"
          >
            {navItems
              .filter((item) => item.active)
              .map((item) => (
                <NavLink
                  key={item.name}
                  to={item.slug}
                  end={item.slug === "/"}
                  className={({ isActive }) =>
                    `px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-subtle text-ink"
                        : "text-ink-secondary hover:text-ink hover:bg-subtle/60"
                    }`
                  }
                >
                  {item.name}
                </NavLink>
              ))}

            <DropdownMenu
              align="left"
              trigger={
                <button
                  type="button"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                    activeCategory
                      ? "bg-brand-soft text-brand"
                      : "text-ink-secondary hover:text-ink hover:bg-subtle/60"
                  }`}
                >
                  <span>{activeCategory || "Topics"}</span>
                  <FiChevronDown className="h-3.5 w-3.5" />
                </button>
              }
            >
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Browse Topics
              </div>
              <button
                type="button"
                onClick={() => handleCategorySelect(null)}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors ${
                  !activeCategory
                    ? "bg-brand-soft text-brand font-medium"
                    : "text-ink-secondary hover:bg-subtle hover:text-ink"
                }`}
              >
                All Topics
              </button>
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategorySelect(category)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-colors ${
                    activeCategory === category
                      ? "bg-brand-soft text-brand font-medium"
                      : "text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`}
                >
                  {category}
                </button>
              ))}
            </DropdownMenu>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              to="/all-posts"
              aria-label="Search articles"
              title="Search articles"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary hover:text-ink hover:border-line-strong hover:bg-subtle transition-all"
            >
              <FiSearch className="h-4 w-4" />
            </Link>

            <ThemeBtn />

            {authStatus ? (
              <>
                <Button
                  size="sm"
                  onClick={() => navigate("/add-post")}
                  className="hidden sm:inline-flex h-9 px-3.5"
                >
                  <FiEdit3 className="h-3.5 w-3.5" />
                  <span>Write</span>
                </Button>

                <DropdownMenu
                  align="right"
                  trigger={
                    <button
                      type="button"
                      aria-label="Open account menu"
                      className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface pl-1.5 pr-2.5 py-1 hover:border-line-strong hover:bg-subtle transition-colors"
                    >
                      <UserAvatar
                        src={userData?.avatarUrl}
                        name={userData?.name}
                        size="xs"
                      />
                      <span className="hidden lg:inline-block max-w-[110px] truncate text-sm font-medium text-ink">
                        {userData?.name}
                      </span>
                      <FiChevronDown className="h-3.5 w-3.5 text-ink-muted hidden sm:block" />
                    </button>
                  }
                >
                  <div className="px-3 py-2 border-b border-line mb-1">
                    <p className="text-sm font-semibold text-ink truncate">
                      {userData?.name}
                    </p>
                    {userData?.email && (
                      <p className="text-xs text-ink-muted truncate">
                        {userData.email}
                      </p>
                    )}
                  </div>
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                  >
                    <FiGrid className="h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    to="/workspace"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                  >
                    <FiBriefcase className="h-4 w-4" />
                    <span>Author Workspace</span>
                  </Link>
                  <Link
                    to="/add-post"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                  >
                    <FiEdit3 className="h-4 w-4" />
                    <span>New Article</span>
                  </Link>
                  <Link
                    to="/all-posts"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-ink-secondary hover:bg-subtle hover:text-ink transition-colors"
                  >
                    <FiUser className="h-4 w-4" />
                    <span>All Articles</span>
                  </Link>
                  <div className="my-1 border-t border-line" />
                  <button
                    type="button"
                    onClick={logoutHandler}
                    className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                  >
                    <FiLogOut className="h-4 w-4" />
                    <span>Sign out</span>
                  </button>
                </DropdownMenu>
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/login")}
                  className="h-9"
                >
                  Sign in
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate("/signup")}
                  className="h-9"
                >
                  Get started
                </Button>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink hover:bg-subtle transition-colors"
            >
              {mobileMenuOpen ? (
                <FiX className="h-4 w-4" />
              ) : (
                <FiMenu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-line py-4 space-y-4">
            <div className="flex flex-col gap-1">
              {navItems
                .filter((item) => item.active)
                .map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.slug}
                    end={item.slug === "/"}
                    className={({ isActive }) =>
                      `px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-brand-soft text-brand"
                          : "text-ink-secondary hover:bg-subtle hover:text-ink"
                      }`
                    }
                  >
                    {item.name}
                  </NavLink>
                ))}
              {authStatus && (
                <NavLink
                  to="/add-post"
                  className={({ isActive }) =>
                    `px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-brand-soft text-brand"
                        : "text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`
                  }
                >
                  Write Article
                </NavLink>
              )}
            </div>

            <div className="border-t border-line pt-3">
              <p className="px-3.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Topics
              </p>
              <div className="flex flex-wrap gap-1.5 px-2">
                <button
                  type="button"
                  onClick={() => handleCategorySelect(null)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                    !activeCategory
                      ? "bg-brand text-white dark:text-zinc-950 border-brand"
                      : "bg-surface text-ink-secondary border-line hover:border-line-strong"
                  }`}
                >
                  All
                </button>
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleCategorySelect(category)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                      activeCategory === category
                        ? "bg-brand text-white dark:text-zinc-950 border-brand"
                        : "bg-surface text-ink-secondary border-line hover:border-line-strong"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {!authStatus ? (
              <div className="grid grid-cols-2 gap-2.5 border-t border-line pt-4">
                <Button
                  variant="outline"
                  onClick={() => navigate("/login")}
                  className="w-full"
                >
                  Sign in
                </Button>
                <Button
                  onClick={() => navigate("/signup")}
                  className="w-full"
                >
                  Get started
                </Button>
              </div>
            ) : (
              <div className="border-t border-line pt-3 flex items-center justify-between px-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserAvatar
                    src={userData?.avatarUrl}
                    name={userData?.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {userData?.name}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {userData?.email}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={logoutHandler}
                  className="text-rose-600 dark:text-rose-400"
                >
                  <FiLogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </div>
            )}
          </div>
        )}
      </Container>
    </header>
  );
}
