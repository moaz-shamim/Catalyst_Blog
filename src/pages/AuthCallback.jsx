import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import authService from "../appwrite/authentiation";
import { login, logout } from "../slices/authentication/authSlice";

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const finalize = async () => {
      const nextRaw = searchParams.get("next") || "/";
      const safeNext =
        nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/";
      const isWelcome = searchParams.get("welcome") === "1";
      const isLinked = searchParams.get("linked") === "1";

      try {
        const userData = await authService.getCurrentUser();
        if (!active) return;

        if (userData) {
          dispatch(login({ userData }));
          if (isWelcome) {
            toast.success("Welcome to Catalyst! Account created with Google.");
          } else if (isLinked) {
            toast.success("Google account linked and signed in!");
          } else {
            toast.success("Signed in with Google successfully!");
          }
          navigate(safeNext, { replace: true });
        } else {
          dispatch(logout());
          navigate("/login?auth_error=oauth_failed", { replace: true });
        }
      } catch {
        if (!active) return;
        dispatch(logout());
        navigate("/login?auth_error=oauth_failed", { replace: true });
      }
    };

    finalize();
    return () => {
      active = false;
    };
  }, [dispatch, navigate, searchParams]);

  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4">
      <div className="editorial-card p-8 max-w-sm w-full text-center space-y-4">
        <div className="mx-auto h-10 w-10 rounded-full border-2 border-brand border-t-transparent animate-spin" />
        <div>
          <h1 className="font-serif text-xl font-bold text-ink">
            Completing sign-in
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Verifying your Google session securely...
          </p>
        </div>
      </div>
    </div>
  );
}
