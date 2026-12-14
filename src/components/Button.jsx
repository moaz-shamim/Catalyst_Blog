const VARIANT_STYLES = {
  primary:
    "bg-brand hover:bg-brand-hover text-white dark:text-zinc-950 shadow-xs focus-visible:ring-brand/40",
  secondary:
    "bg-subtle hover:bg-line text-ink border border-line focus-visible:ring-line-strong",
  outline:
    "bg-transparent hover:bg-subtle text-ink border border-line-strong focus-visible:ring-brand/30",
  ghost:
    "bg-transparent hover:bg-subtle text-ink-secondary hover:text-ink focus-visible:ring-line-strong",
  danger:
    "bg-rose-600 hover:bg-rose-700 text-white shadow-xs focus-visible:ring-rose-500/40",
};

const SIZE_STYLES = {
  sm: "px-3 py-1.5 text-xs gap-1.5 rounded-lg",
  md: "px-4 py-2.5 text-sm gap-2 rounded-xl",
  lg: "px-6 py-3 text-base gap-2.5 rounded-xl",
};

export default function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  bgColor,
  textColor,
  className = "",
  loading = false,
  disabled = false,
  ...props
}) {
  const useLegacyColor = Boolean(bgColor || textColor);
  const variantClasses = useLegacyColor
    ? `${bgColor || "bg-brand hover:bg-brand-hover"} ${textColor || "text-white"}`
    : VARIANT_STYLES[variant] || VARIANT_STYLES.primary;

  return (
    <button
      type={type}
      disabled={loading || disabled}
      className={`inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.99] ${SIZE_STYLES[size] || SIZE_STYLES.md} ${variantClasses} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="inline-flex items-center justify-center gap-2">
          <svg
            className="animate-spin h-4 w-4 text-current"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          {typeof children === "string" ? <span>{children}</span> : children}
        </span>
      ) : (
        children
      )}
    </button>
  );
}
