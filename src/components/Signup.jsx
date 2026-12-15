import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm } from "react-hook-form";
import {
  FiAlertCircle,
  FiArrowRight,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiUser,
} from "react-icons/fi";
import { toast } from "react-toastify";
import authService from "../appwrite/authentiation";
import { login as authSliceLogin } from "../slices/authentication/authSlice";
import { Button, Input } from "./index";
import GoogleAuthButton from "./auth/GoogleAuthButton";

export default function Signup() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const create = async (data) => {
    setError("");
    setLoading(true);

    try {
      const account = await authService.createAccount(data);
      if (account) {
        const userData = await authService.getCurrentUser();
        if (userData) {
          dispatch(authSliceLogin({ userData }));
        }
        toast.success("Account created successfully!");
        navigate("/", { replace: true });
      }
    } catch (err) {
      const message = err?.message || "Could not create account.";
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
            <FiUser className="h-5 w-5" />
          </div>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-ink">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Join Catalyst to write, publish, and connect with readers.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <FiAlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <GoogleAuthButton
          label="Sign up with Google"
          redirectTo="/"
          disabled={loading}
          onError={(msg) => setError(msg)}
        />

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-line" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            or register with email
          </span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={handleSubmit(create)} className="space-y-4" noValidate>
          <Input
            label="Full name"
            placeholder="Jane Doe"
            autoComplete="name"
            icon={<FiUser className="h-4 w-4" />}
            error={errors.name?.message}
            {...register("name", {
              required: "Full name is required",
            })}
          />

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
              placeholder="At least 8 characters"
              autoComplete="new-password"
              icon={<FiLock className="h-4 w-4" />}
              className="pr-10"
              hint="Use at least 8 characters."
              error={errors.password?.message}
              {...register("password", {
                required: "Password is required",
                minLength: {
                  value: 8,
                  message: "Password must be at least 8 characters",
                },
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
            {loading ? "Creating account..." : "Create Account"}
            {!loading && <FiArrowRight className="h-4 w-4" />}
          </Button>
        </form>

        <p className="mt-6 pt-5 border-t border-line text-center text-sm text-ink-secondary">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-brand hover:underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
