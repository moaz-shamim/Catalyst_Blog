import { useEffect, useRef, useState } from "react";

const storageKey = (userId, postId) => `blog-reading:${userId || "guest"}:${postId}`;

export default function useReadingProgress({ postId, userId, contentReady }) {
  const articleRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(() => Boolean(localStorage.getItem(`${storageKey(userId, postId)}:completed`)));

  useEffect(() => {
    if (!postId || !contentReady) return undefined;
    setCompleted(Boolean(localStorage.getItem(`${storageKey(userId, postId)}:completed`)));
    localStorage.setItem(`${storageKey(userId, postId)}:opened`, new Date().toISOString());
    const saved = Number(localStorage.getItem(storageKey(userId, postId)) || 0);
    if (saved > 0 && saved < 100) window.scrollTo({ top: saved, behavior: "auto" });
    let frame;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const article = articleRef.current;
        if (!article) return;
        const rect = article.getBoundingClientRect();
        const total = Math.max(1, article.scrollHeight - window.innerHeight);
        const current = Math.min(total, Math.max(0, -rect.top));
        const value = Math.round((current / total) * 100);
        setProgress(value);
        localStorage.setItem(storageKey(userId, postId), String(window.scrollY));
        if (value >= 95) {
          setCompleted(true);
          localStorage.setItem(`${storageKey(userId, postId)}:completed`, "true");
        }
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [postId, userId, contentReady]);

  return { articleRef, progress, completed };
}
