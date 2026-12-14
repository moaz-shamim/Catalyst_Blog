import React, { useId } from "react";

const Input = React.forwardRef(function Input(
  {
    label,
    type = "text",
    className = "",
    error = "",
    hint = "",
    icon = null,
    ...props
  },
  ref
) {
  const id = useId();
  return (
    <div className="w-full">
      {label && (
        <label
          className="block text-sm font-medium text-ink mb-1.5"
          htmlFor={id}
        >
          {label}
        </label>
      )}

      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted">
            {icon}
          </span>
        )}
        <input
          type={type}
          id={id}
          ref={ref}
          className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand disabled:opacity-60 disabled:cursor-not-allowed ${
            icon ? "pl-10" : ""
          } ${
            error
              ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
              : "border-line hover:border-line-strong"
          } ${
            type === "file"
              ? "file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand hover:file:bg-brand/20 cursor-pointer py-2"
              : ""
          } ${className}`}
          aria-invalid={error ? "true" : undefined}
          {...props}
        />
      </div>

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="mt-1.5 text-xs text-ink-muted">{hint}</p>
      )}
    </div>
  );
});

export default Input;
