import { useState } from "react";
import { getAuthorInitials } from "../../utils/postUtils";

const SIZE_CLASSES = {
  xs: "h-7 w-7 text-[11px] rounded-lg",
  sm: "h-8 w-8 text-xs rounded-full",
  md: "h-9 w-9 text-xs rounded-full",
  lg: "h-12 w-12 text-base rounded-2xl",
  xl: "h-14 w-14 text-lg rounded-2xl",
};

export default function UserAvatar({
  src,
  name = "User",
  size = "md",
  className = "",
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name || "User avatar"}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`shrink-0 object-cover border border-line bg-subtle ${sizeClass} ${className}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-brand-soft text-brand font-semibold select-none ${sizeClass} ${className}`}
    >
      {getAuthorInitials(name)}
    </span>
  );
}
