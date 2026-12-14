import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FiMoon, FiSun } from "react-icons/fi";
import { lightTheme, darkTheme } from "../slices/theme/themeSlice";

export default function ThemeBtn({ className = "" }) {
  const dispatch = useDispatch();
  const themeMode = useSelector((state) => state.theme.themeMode);

  useEffect(() => {
    try {
      const storedThemeMode = JSON.parse(localStorage.getItem("mode"));
      if (storedThemeMode === "dark") {
        dispatch(darkTheme());
      } else if (storedThemeMode === "light") {
        dispatch(lightTheme());
      } else if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
        dispatch(darkTheme());
      } else {
        dispatch(lightTheme());
      }
    } catch {
      dispatch(lightTheme());
    }
  }, [dispatch]);

  const toggleTheme = () => {
    const next = themeMode === "dark" ? "light" : "dark";
    dispatch(next === "dark" ? darkTheme() : lightTheme());
    localStorage.setItem("mode", JSON.stringify(next));
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${themeMode === "dark" ? "light" : "dark"} mode`}
      title={`Switch to ${themeMode === "dark" ? "light" : "dark"} mode`}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary hover:text-ink hover:border-line-strong hover:bg-subtle transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${className}`}
    >
      {themeMode === "dark" ? (
        <FiSun className="h-4 w-4 text-amber-400" />
      ) : (
        <FiMoon className="h-4 w-4 text-ink-secondary" />
      )}
    </button>
  );
}
