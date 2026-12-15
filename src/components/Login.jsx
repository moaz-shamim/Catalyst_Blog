import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import {
  FiAlertCircle,
  FiArrowRight,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
} from "react-icons/fi";
import { toast } from "react-toastify";
import authService from "../appwrite/authentiation";
import { login as authSliceLogin } from "../slices/authentication/authSlice";
import { Button, Input } from "./index";
import GoogleAuthButton from "./auth/GoogleAuthButton";

const OAUTH_ERROR_MESSAGES = {
  cancelled:
    "Google sign-in was cancelled. You can try again or sign in with your email and password.",
  invalid_state:
    "Your sign-in session expired or could not be verified. Please try signing in again.",
  unverified_email:
    "Your Google account email is not verified. Please verify it with Google or use email/password sign-in.",
  google_not_configured:
    "Google Sign-In is not configured on this server yet. Use email/password sign-in or configure Google OAuth on the backend.",
  oauth_failed:
    "Google sign-in could not be completed. Please try again.",
};

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useDispatch();

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const authErrorCode = searchParams.get("auth_error");
  const isLoggedOut =
    searchParams.get("logged_out") === "1" ||
    Boolean(location.state?.loggedOut);
  const redirectTarget = location.state?.from || "/";

  useEffect(() => {
    if (authErrorCode && OAUTH_ERROR_MESSAGES[authErrorCode]) {
      setError(OAUTH_ERROR_MESSAGES[authErrorCode]);
    }
  }, [authErrorCode]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const dismissLoggedOutBanner = () => {
    if (searchParams.has("logged_out")) {
      const next = new URLSearchParams(searchParams);
      next.delete("logged_out");
      setSearchParams(next, { replace: true });
    }
    if (location.state?.loggedOut) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  };

  const login = async (data) => {
    setError("");
    setLoading(true);

    try {
      const session = await authService.login(data);
      if (session) {
        const userData = await authService.getCurrentUser();
        if (userData) {
          dispatch(authSliceLogin({ userData }));
        }
        toast.success("Welcome back! Signed in successfully.");
        navigate(redirectTarget, { replace: true });
      }
    } catch (err) {
      const message = err?.message || "Invalid email or password.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="editorial-card p-6 sm:p-9 shadow-elevated">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand shadow-xs">
            <FiLock className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-ink">
            Welcome back
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Sign in to continue to your Catalyst workspace.
          </p>
        </div>

        {isLoggedOut && !error && (
          <div
            role="status"
            className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            <div className="flex items-start gap-2.5">
              <FiCheckCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>
                You&apos;ve been signed out safely. Your session has been
                cleared.
              </span>
            </div>
            <button
              type="button"
              onClick={dismissLoggedOutBanner}
              aria-label="Dismiss notice"
              className="text-xs font-medium opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <FiAlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Social / Google OAuth Sign-In */}
        {/* <GoogleAuthButton
          label="Continue with Google"
          redirectTo={redirectTarget}
          disabled={loading}
          onError={(msg) => setError(msg)}
        /> */}

        {/* Visual Divider */}
        {/* <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-line" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            or continue with email
          </span>
          <div className="h-px flex-1 bg-line" />
        </div> */}

        <form onSubmit={handleSubmit(login)} className="space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            icon={<FiMail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register("email", {
              required: "Email address is required",
              validate: {
                matchPattern: (value) =>
                  /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(value) ||
                  "Email address must be a valid address",
              },
            })}
          />

          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              icon={<FiLock className="h-4 w-4" />}
              className="pr-10"
              error={errors.password?.message}
              {...register("password", {
                required: "Password is required",
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-[34px] rounded-md p-0.5 text-ink-muted hover:text-ink transition-colors"
            >
              {showPassword ? (
                <FiEyeOff className="h-4 w-4" />
              ) : (
                <FiEye className="h-4 w-4" />
              )}
            </button>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full mt-2"
            loading={loading}
          >
            {loading ? "Signing in..." : "Sign in"}
            {!loading && <FiArrowRight className="h-4 w-4" />}
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-ink-secondary">
          <span>
            New to Catalyst?{" "}
            <Link
              to="/signup"
              className="font-semibold text-brand hover:underline underline-offset-4"
            >
              Create account
            </Link>
          </span>
          <Link
            to="/all-posts"
            className="text-xs font-medium text-ink-muted hover:text-ink transition-colors"
          >
            Browse articles
          </Link>
        </div>
      </div>
    </div>
  );
}
