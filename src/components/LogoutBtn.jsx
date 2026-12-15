import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FiLogOut } from "react-icons/fi";
import { toast } from "react-toastify";
import authService from "../appwrite/authentiation";
import { logout } from "../slices/authentication/authSlice";

export default function LogoutBtn({ className = "", onLoggedOut }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);

  const logoutHandler = async () => {
    if (pending) return;
    setPending(true);
    try {
      await authService.logout();
      dispatch(logout());
      toast.success("Signed out successfully");
      onLoggedOut?.();
      navigate("/login?logged_out=1", {
        replace: true,
        state: { loggedOut: true },
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={logoutHandler}
      disabled={pending}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-ink-secondary hover:text-rose-600 dark:hover:text-rose-400 hover:bg-subtle transition-colors disabled:opacity-60 ${className}`}
    >
      <FiLogOut className="h-4 w-4" />
      <span>{pending ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}
