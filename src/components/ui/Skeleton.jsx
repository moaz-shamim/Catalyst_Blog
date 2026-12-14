export function SkeletonBox({ className = "" }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-subtle ${className}`}
      aria-hidden="true"
    />
  );
}

export function PostCardSkeleton() {
  return (
    <div className="editorial-card overflow-hidden p-4 space-y-4">
      <SkeletonBox className="aspect-[16/10] w-full rounded-xl" />
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <SkeletonBox className="h-5 w-24 rounded-full" />
          <SkeletonBox className="h-4 w-16" />
        </div>
        <SkeletonBox className="h-6 w-4/5" />
        <SkeletonBox className="h-4 w-full" />
        <SkeletonBox className="h-4 w-2/3" />
      </div>
      <div className="pt-2 border-t border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SkeletonBox className="h-7 w-7 rounded-full" />
          <SkeletonBox className="h-4 w-24" />
        </div>
        <SkeletonBox className="h-4 w-16" />
      </div>
    </div>
  );
}

export function PostDetailSkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-4">
        <SkeletonBox className="h-6 w-28 rounded-full" />
        <SkeletonBox className="h-12 w-full" />
        <SkeletonBox className="h-12 w-3/4" />
        <div className="flex items-center gap-3 pt-2">
          <SkeletonBox className="h-10 w-10 rounded-full" />
          <div className="space-y-1.5">
            <SkeletonBox className="h-4 w-32" />
            <SkeletonBox className="h-3 w-44" />
          </div>
        </div>
      </div>
      <SkeletonBox className="aspect-[16/9] w-full rounded-2xl" />
      <div className="space-y-4">
        <SkeletonBox className="h-4 w-full" />
        <SkeletonBox className="h-4 w-full" />
        <SkeletonBox className="h-4 w-5/6" />
        <SkeletonBox className="h-4 w-full" />
        <SkeletonBox className="h-4 w-2/3" />
      </div>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="editorial-card p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <SkeletonBox className="aspect-[16/10] w-full lg:col-span-7 rounded-2xl" />
        <div className="lg:col-span-5 space-y-4">
          <SkeletonBox className="h-6 w-28 rounded-full" />
          <SkeletonBox className="h-10 w-full" />
          <SkeletonBox className="h-10 w-4/5" />
          <SkeletonBox className="h-4 w-full" />
          <SkeletonBox className="h-4 w-5/6" />
          <SkeletonBox className="h-8 w-40 pt-2" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <PostCardSkeleton />
        <PostCardSkeleton />
        <PostCardSkeleton />
      </div>
    </div>
  );
}
