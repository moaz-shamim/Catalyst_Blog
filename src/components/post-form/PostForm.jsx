import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  FiArrowLeft,
  FiImage,
  FiSave,
  FiSend,
  FiSettings,
  FiUploadCloud,
} from "react-icons/fi";
import databaseService from "../../appwrite/dataBase";
import storageService from "../../appwrite/storage";
import { CATEGORIES } from "../../utils/postUtils";
import { Badge, Button, Input, RTE, Select, SkeletonBox } from "../";

export default function PostForm({ post }) {
  const navigate = useNavigate();
  const userData = useSelector((state) => state.auth.userData);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [imagePreview, setImagePreview] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    getValues,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: post?.title || "",
      slug: post?.$id || "",
      content: post?.content || "",
      status: post?.status || "active",
      category: post?.category || "Web Tech",
    },
  });

  const watchedImage = watch("image");

  useEffect(() => {
    if (watchedImage && watchedImage[0]) {
      const url = URL.createObjectURL(watchedImage[0]);
      setImagePreview(url);
      return () => URL.revokeObjectURL(url);
    }
    setImagePreview(null);
    return undefined;
  }, [watchedImage]);

  const submit = async (data) => {
    try {
      setIsLoading(true);
      if (post) {
        const file = data.image?.[0]
          ? await storageService.uploadFile(data.image[0])
          : null;

        if (file) {
          storageService.deleteFile(post.featuredImage);
        }

        const dbPost = await databaseService.updatePost(post.$id, {
          ...data,
          featuredImage: file ? file.$id : undefined,
        });

        if (dbPost) {
          toast.success("Post Updated successfully");
          navigate(`/post/${dbPost.$id}`);
        } else {
          toast.error("Failed to update post. Please try again.");
        }
      } else {
        const file = await storageService.uploadFile(data.image[0]);

        if (file) {
          const fileId = file.$id;
          data.featuredImage = fileId;

          const dbPost = await databaseService.createPost({
            ...data,
            userId: userData.$id,
            userName: userData.name,
          });

          if (dbPost) {
            toast.success("Post created successfully!");
            navigate(`/post/${dbPost.$id}`);
          } else {
            toast.error("Failed to create post. Please try again.");
          }
        } else {
          toast.error("Failed to upload featured image.");
        }
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error("An error occurred while saving your post.");
    } finally {
      setIsLoading(false);
    }
  };

  const slugTransform = useCallback((value) => {
    if (value && typeof value === "string") {
      return value
        .trim()
        .toLowerCase()
        .replace(/[^a-zA-Z\d\s]+/g, "-")
        .replace(/\s/g, "-");
    }
    return "";
  }, []);

  useEffect(() => {
    const subscription = watch((value, { name }) => {
      if (name === "title" && !post) {
        setValue("slug", slugTransform(value.title), { shouldValidate: true });
      }
    });

    return () => subscription.unsubscribe();
  }, [watch, slugTransform, setValue, post]);

  useEffect(() => {
    if (post) {
      reset({
        title: post.title,
        slug: post.$id,
        content: post.content,
        status: post.status,
        category: post.category || "Web Tech",
      });
    }
    setIsInitializing(false);
  }, [post, reset]);

  if (isInitializing) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-5">
          <SkeletonBox className="h-12 w-full" />
          <SkeletonBox className="h-12 w-full" />
          <SkeletonBox className="h-[460px] w-full" />
        </div>
        <div className="lg:col-span-4 space-y-5">
          <SkeletonBox className="h-80 w-full" />
        </div>
      </div>
    );
  }

  const existingImageSrc = post?.featuredImage
    ? storageService.getFileView(post.featuredImage)
    : null;
  const activePreviewSrc = imagePreview || existingImageSrc;

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6" noValidate>
      {/* Editor Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-1.5">
          <Link
            to={post ? `/post/${post.$id}` : "/dashboard"}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink transition-colors"
          >
            <FiArrowLeft className="h-3.5 w-3.5" />
            {post ? "Back to article" : "Back to dashboard"}
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              {post ? "Edit Article" : "Write New Article"}
            </h1>
            <Badge variant={post ? "warning" : "brand"}>
              {post ? "Editing" : "New Draft"}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(-1)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button type="submit" loading={isLoading}>
            {post ? (
              <>
                <FiSave className="h-4 w-4" />
                {isLoading ? "Updating..." : "Update Article"}
              </>
            ) : (
              <>
                <FiSend className="h-4 w-4" />
                {isLoading ? "Publishing..." : "Publish Article"}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Two-Column Editor Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left: Primary Writing Surface */}
        <div className="lg:col-span-8 space-y-6">
          <div className="editorial-card p-5 sm:p-6 space-y-5">
            <Input
              label="Article Title"
              placeholder="Give your story a clear, compelling title..."
              className="text-base font-medium"
              error={errors.title?.message}
              {...register("title", { required: "Title is required" })}
            />

            <Input
              label="URL Slug"
              placeholder="article-url-slug"
              className="font-mono text-xs sm:text-sm"
              readOnly={Boolean(post)}
              hint={
                post
                  ? "Article slug is locked after creation."
                  : "Auto-generated from title. Used as the unique article URL."
              }
              error={errors.slug?.message}
              {...register("slug", { required: "Slug is required" })}
              onInput={(e) => {
                if (!post) {
                  setValue("slug", slugTransform(e.currentTarget.value), {
                    shouldValidate: true,
                  });
                }
              }}
            />

            <RTE
              label="Article Content"
              name="content"
              control={control}
              defaultValue={getValues("content")}
            />
          </div>
        </div>

        {/* Right: Publishing Sidebar */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div className="editorial-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-line">
              <FiSettings className="h-4 w-4 text-brand" />
              <h2 className="text-sm font-semibold text-ink">
                Publishing Settings
              </h2>
            </div>

            <Select
              label="Visibility Status"
              options={[
                { value: "active", label: "Active (Published)" },
                { value: "inactive", label: "Inactive (Draft)" },
              ]}
              {...register("status", { required: true })}
            />

            <Select
              label="Topic Category"
              options={CATEGORIES}
              {...register("category", { required: true })}
            />
          </div>

          <div className="editorial-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-line">
              <FiImage className="h-4 w-4 text-brand" />
              <h2 className="text-sm font-semibold text-ink">
                Cover Image
              </h2>
            </div>

            {activePreviewSrc ? (
              <div className="overflow-hidden rounded-xl border border-line bg-subtle">
                <img
                  src={activePreviewSrc}
                  alt={post?.title || "Cover preview"}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-subtle/50 p-4 text-center">
                <FiUploadCloud className="h-7 w-7 text-ink-muted mb-2" />
                <p className="text-xs font-medium text-ink-secondary">
                  Upload a 16:10 cover image
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  PNG, JPG, JPEG, GIF or WebP
                </p>
              </div>
            )}

            <Input
              label={post ? "Replace Cover Image (optional)" : "Upload Cover Image"}
              type="file"
              accept="image/png, image/jpg, image/jpeg, image/gif, image/webp"
              error={errors.image?.message}
              {...register("image", {
                required: !post ? "Cover image is required" : false,
              })}
            />
          </div>
        </aside>
      </div>
    </form>
  );
}
