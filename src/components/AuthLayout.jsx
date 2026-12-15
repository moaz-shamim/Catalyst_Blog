import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import authService from "../appwrite/authentiation";
import { login, logout } from "../slices/authentication/authSlice";

export default function Protected({ children, authentication = true }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const authStatus = useSelector((state) => state.auth.status);
  const [verifying, setVerifying] = useState(false);

  const isAuthorized = authentication ? authStatus : !authStatus;

  useEffect(() => {
    if (authentication && !authStatus) {
      navigate("/login", {
        replace: true,
        state: { from: `${location.pathname}${location.search}` },
      });
    } else if (!authentication && authStatus) {
      navigate("/", { replace: true });
    }
  }, [authStatus, authentication, navigate, location.pathname, location.search]);

  useEffect(() => {
    if (!authentication) return undefined;

    const handlePageShow = async (event) => {
      if (!event.persisted) return;
      setVerifying(true);
      try {
        const userData = await authService.getCurrentUser();
        if (userData) {
          dispatch(login({ userData }));
        } else {
          dispatch(logout());
          navigate("/login", { replace: true });
        }
      } catch {
        dispatch(logout());
        navigate("/login", { replace: true });
      } finally {
        setVerifying(false);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, [authentication, dispatch, navigate]);

  if (!isAuthorized || verifying) {
    return (
      <div className="w-full min-h-[60vh] flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-brand border-t-transparent animate-spin" />
          <p className="text-sm text-ink-muted">Checking session...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
