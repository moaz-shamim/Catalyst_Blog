import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import databaseService from "../appwrite/dataBase";
import { Container, PostForm, SkeletonBox } from "../components";

function EditPost() {
  const [post, setPost] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const { slug } = useParams();
  const navigate = useNavigate();
  const userData = useSelector((state) => state.auth.userData);

  useEffect(() => {
    if (slug) {
      setIsLoading(true);
      databaseService
        .getPost(slug)
        .then((fetchedPost) => {
          if (!fetchedPost) {
            navigate("/");
          } else if (userData?.$id && fetchedPost.userId !== userData.$id) {
            toast.error("You do not have permission to edit this article.");
            navigate(`/post/${fetchedPost.$id}`);
          } else {
            setPost(fetchedPost);
          }
        })
        .finally(() => setIsLoading(false));
    } else {
      navigate("/");
    }
  }, [slug, navigate, userData?.$id]);

  return (
    <section className="py-8 sm:py-12">
      <Container>
        {isLoading ? (
          <div className="space-y-6">
            <SkeletonBox className="h-16 w-full" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <SkeletonBox className="lg:col-span-8 h-[520px]" />
              <SkeletonBox className="lg:col-span-4 h-80" />
            </div>
          </div>
        ) : post ? (
          <PostForm post={post} />
        ) : null}
      </Container>
    </section>
  );
}

export default EditPost;
