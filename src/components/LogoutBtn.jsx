import authService from "../appwrite/authentiation";
import { useDispatch } from "react-redux";
import { logout } from "../slices/authentication/authSlice";
import { FiLogOut } from "react-icons/fi";
import { toast } from "react-toastify";

export default function LogoutBtn({ className = "", onLoggedOut }) {
  const dispatch = useDispatch();

  const logoutHandler = () => {
    authService.logout().then(() => {
      dispatch(logout());
      toast.success("Signed out successfully");
      onLoggedOut?.();
    });
  };

  return (
    <button
      type="button"
      onClick={logoutHandler}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-ink-secondary hover:text-rose-600 dark:hover:text-rose-400 hover:bg-subtle transition-colors ${className}`}
    >
      <FiLogOut className="h-4 w-4" />
      <span>Logout</span>
    </button>
  );
}
