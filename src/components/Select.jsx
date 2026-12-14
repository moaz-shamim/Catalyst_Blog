import React, { useId } from "react";
import { FiChevronDown } from "react-icons/fi";

const Select = React.forwardRef(function Select(
  {
    options = [],
    label,
    className = "",
    error = "",
    placeholder = "",
    ...props
  },
  ref
) {
  const id = useId();

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-ink mb-1.5"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <select
          {...props}
          id={id}
          ref={ref}
          className={`w-full appearance-none rounded-xl border bg-surface px-3.5 py-2.5 pr-10 text-sm text-ink transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand disabled:opacity-60 disabled:cursor-not-allowed ${
            error
              ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
              : "border-line hover:border-line-strong"
          } ${className}`}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options?.map((option) => {
            const value = typeof option === "object" ? option.value : option;
            const text = typeof option === "object" ? option.label : option;
            return (
              <option key={value} value={value}>
                {text}
              </option>
            );
          })}
        </select>
        <FiChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
        />
      </div>

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
});

export default Select;
