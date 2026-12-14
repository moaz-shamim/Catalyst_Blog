import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import databaseService from "../appwrite/dataBase";
import { Container, PostForm, SkeletonBox } from "../components";

function EditPost() {
  const [post, setPost] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const { slug } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (slug) {
      setIsLoading(true);
      databaseService
        .getPost(slug)
        .then((fetchedPost) => {
          if (fetchedPost) {
            setPost(fetchedPost);
          } else {
            navigate("/");
          }
        })
        .finally(() => setIsLoading(false));
    } else {
      navigate("/");
    }
  }, [slug, navigate]);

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
