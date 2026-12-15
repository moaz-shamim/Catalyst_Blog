import conf from "../environment_export/config";
import { Client, Databases, Query } from "appwrite";

export class DataBaseService {
  client = new Client();
  databases;

  constructor() {
    this.client
      .setEndpoint(conf.appwriteURL) // Your API Endpoint
      .setProject(conf.appwriteProjectId); // Your project ID
    this.databases = new Databases(this.client);
  }

  // Create Post Service Method
  async createPost({userName, title, slug, content, featuredImage, status, userId,category }) {
    try {
      return await this.databases.createDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        slug,
        {
          title,
          content: String(content),
          featuredImage,
          status,
          userId,
          userName,
          category
        }
      );
    } catch (error) {
      console.log("Appwrite Service :: createPost :: error", error);
    }
  }

  // Update Post Service Method
  async updatePost(slug, { title, content, featuredImage, status, category }) {
    try {
      const payload = {};
      if (title !== undefined) payload.title = title;
      if (content !== undefined) payload.content = content;
      if (featuredImage !== undefined) payload.featuredImage = featuredImage;
      if (status !== undefined) payload.status = status;
      if (category !== undefined) payload.category = category;

      return await this.databases.updateDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        slug,
        payload
      );
    } catch (error) {
      console.log("Appwrite Service :: updatePost :: error", error);
    }
  }

  // Delete Post Servie Method
  async deletePost(slug) {
    try {
      await this.databases.deleteDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        slug
      );
      return true;
    } catch (error) {
      console.log("Appwrite Service :: deletePost :: error", error);
      return false;
    }
  }

  // Get a particular Post Servie Method
  async getPost(slug) {
    try {
      return await this.databases.getDocument(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        slug
      );
    } catch (error) {
      console.log("Appwrite Service :: getPost :: error", error);
      return false;
    }
  }

  async getPosts(queries = [ Query.equal("status", "active"), Query.limit(100) ] ) {
    try {
      const effectiveQueries =
        Array.isArray(queries) && queries.length === 0
          ? [Query.limit(100)]
          : queries;
      return await this.databases.listDocuments(
        conf.appwriteDatabaseId,
        conf.appwriteCollectionId,
        effectiveQueries
      );
    } catch (error) {
      console.log("Appwrite Service :: getPosts :: error", error);
      return false;
    }
  }

  async getAllPosts(baseQueries = []) {
    try {
      const documents = [];
      const pageSize = 100;
      let offset = 0;
      let hasMore = true;

      while (hasMore) {
        const response = await this.databases.listDocuments(
          conf.appwriteDatabaseId,
          conf.appwriteCollectionId,
          [...baseQueries, Query.limit(pageSize), Query.offset(offset)]
        );
        const batch = response?.documents || [];
        documents.push(...batch);
        if (batch.length < pageSize || documents.length >= (response?.total || 0)) {
          hasMore = false;
        } else {
          offset += pageSize;
        }
      }

      return { total: documents.length, documents };
    } catch (error) {
      console.log("Appwrite Service :: getAllPosts :: error", error);
      return false;
    }
  }
}

const databaseService = new DataBaseService();

export default databaseService;
