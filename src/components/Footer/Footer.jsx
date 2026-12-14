import { Link, NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import { FiGithub, FiLinkedin, FiMail } from "react-icons/fi";
import Container from "../container/Container";
import { CATEGORIES } from "../../utils/postUtils";

export default function Footer() {
  const authStatus = useSelector((state) => state.auth.status);

  return (
    <footer className="border-t border-line bg-surface/70 text-ink">
      <Container className="py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white dark:text-zinc-950">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="currentColor"
                  viewBox="0 0 32 32"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <path d="M27.912 7.289l-10.324-5.961c-0.455-0.268-1.002-0.425-1.588-0.425s-1.133 0.158-1.604 0.433l0.015-0.008-10.324 5.961c-0.955 0.561-1.586 1.582-1.588 2.75v11.922c0.002 1.168 0.635 2.189 1.574 2.742l0.016 0.008 10.322 5.961c0.455 0.267 1.004 0.425 1.59 0.425 0.584 0 1.131-0.158 1.602-0.433l-0.014 0.008 10.322-5.961c0.955-0.561 1.586-1.582 1.588-2.75v-11.922c-0.002-1.168-0.633-2.189-1.573-2.742z" />
                </svg>
              </div>
              <span className="font-serif text-xl font-bold tracking-tight">
                Catalyst
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-ink-secondary">
              An editorial publishing platform for thoughtful perspectives across
              web engineering, science, finance, culture, and travel.
            </p>

            <div className="flex items-center gap-2.5 pt-1">
              <a
                rel="noopener noreferrer"
                target="_blank"
                href="http://www.linkedin.com/in/md-moaz-shamim-241672211"
                aria-label="LinkedIn"
                title="LinkedIn"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-canvas text-ink-secondary hover:text-brand hover:border-brand/40 transition-colors"
              >
                <FiLinkedin className="h-4 w-4" />
              </a>
              <a
                aria-label="Send email"
                title="Email"
                rel="noopener noreferrer"
                href="mailto:moaz.shamim1575@gmail.com"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-canvas text-ink-secondary hover:text-brand hover:border-brand/40 transition-colors"
              >
                <FiMail className="h-4 w-4" />
              </a>
              <a
                aria-label="GitHub"
                title="GitHub"
                rel="noopener noreferrer"
                target="_blank"
                href="https://github.com/moaz-shamim"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-canvas text-ink-secondary hover:text-brand hover:border-brand/40 transition-colors"
              >
                <FiGithub className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    isActive
                      ? "font-medium text-brand"
                      : "text-ink-secondary hover:text-ink transition-colors"
                  }
                >
                  Home
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/all-posts"
                  className={({ isActive }) =>
                    isActive
                      ? "font-medium text-brand"
                      : "text-ink-secondary hover:text-ink transition-colors"
                  }
                >
                  Explore Articles
                </NavLink>
              </li>
              {authStatus ? (
                <>
                  <li>
                    <NavLink
                      to="/add-post"
                      className={({ isActive }) =>
                        isActive
                          ? "font-medium text-brand"
                          : "text-ink-secondary hover:text-ink transition-colors"
                      }
                    >
                      Write a Story
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/dashboard"
                      className={({ isActive }) =>
                        isActive
                          ? "font-medium text-brand"
                          : "text-ink-secondary hover:text-ink transition-colors"
                      }
                    >
                      Creator Dashboard
                    </NavLink>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <NavLink
                      to="/login"
                      className={({ isActive }) =>
                        isActive
                          ? "font-medium text-brand"
                          : "text-ink-secondary hover:text-ink transition-colors"
                      }
                    >
                      Sign in
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/signup"
                      className={({ isActive }) =>
                        isActive
                          ? "font-medium text-brand"
                          : "text-ink-secondary hover:text-ink transition-colors"
                      }
                    >
                      Create Account
                    </NavLink>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Topics Column */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Topics
            </h4>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((category) => (
                <Link
                  key={category}
                  to="/"
                  state={{ data: category }}
                  className="rounded-full border border-line bg-canvas px-3 py-1 text-xs font-medium text-ink-secondary hover:border-brand/40 hover:text-brand transition-colors"
                >
                  {category}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <p>© {new Date().getFullYear()} Catalyst Blog. Built for focused reading & writing.</p>
          <p>Crafted with React, Tailwind & Appwrite</p>
        </div>
      </Container>
    </footer>
  );
}
