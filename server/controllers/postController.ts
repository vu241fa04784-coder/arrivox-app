import { Response } from "express";
import { dbStore } from "../dbStore";
import { AuthRequest } from "../middleware/authMiddleware";
import { uploadToCloud } from "../middleware/uploadMiddleware";

export async function createPost(req: any, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { caption } = req.body;
    let imageUrls: string[] = [];

    if (req.files && Array.isArray(req.files)) {
      // Process multiple files in post
      for (const file of req.files) {
        const url = await uploadToCloud(file as Express.Multer.File);
        imageUrls.push(url);
      }
    } else if (req.file) {
      // Single file
      const url = await uploadToCloud(req.file);
      imageUrls.push(url);
    }

    if (imageUrls.length === 0) {
      res.status(400).json({ error: "At least one image or video upload is required for creating a post." });
      return;
    }

    const post = dbStore.posts.create(
      req.user._id,
      req.user.username,
      req.user.profilePic,
      imageUrls,
      caption || ""
    );

    res.status(201).json({ message: "Post and assets uploaded successfully.", post });
  } catch (error: any) {
    console.error("Error creating post:", error);
    res.status(500).json({ error: "An unexpected error occurred during post asset creation." });
  }
}

export async function getAllPosts(req: AuthRequest, res: Response) {
  try {
    const posts = dbStore.posts.find();
    res.status(200).json({ posts });
  } catch (error) {
    res.status(500).json({ error: "Failed to grab post feeds." });
  }
}

export async function getPostById(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const post = dbStore.posts.findById(id);
    if (!post) {
      res.status(404).json({ error: "Post item not found." });
      return;
    }
    res.status(200).json({ post });
  } catch (error) {
    res.status(500).json({ error: "Error retrieving post details." });
  }
}

export async function deletePost(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { id } = req.params;
    const success = dbStore.posts.delete(id, req.user._id);

    if (!success) {
      res.status(403).json({ error: "Unauthorized. Post not found or is owned by another creator." });
      return;
    }

    res.status(200).json({ success: true, message: "Post deleted successfully." });
  } catch (error) {
    res.status(500).json({ error: "Failed to purge post item." });
  }
}

export async function editPostCaption(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { id } = req.params;
    const { caption } = req.body;

    const post = dbStore.posts.updateCaption(id, req.user._id, caption || "");
    if (!post) {
      res.status(403).json({ error: "Post not found or unauthorized editing access." });
      return;
    }

    res.status(200).json({ message: "Caption updated successfully.", post });
  } catch (error) {
    res.status(500).json({ error: "Failed to update caption." });
  }
}

export async function likePost(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { id } = req.params;
    const result = dbStore.posts.like(id, req.user._id);

    if (!result) {
      res.status(404).json({ error: "Post item not found." });
      return;
    }

    const { post, isLiked } = result;

    if (isLiked && post.userId !== req.user._id) {
      // Send a Notification to post owner
      dbStore.notifications.create(
        req.user._id,
        req.user.username,
        req.user.profilePic,
        post.userId,
        "like",
        `${req.user.username} liked your post`,
        post._id
      );
    }

    res.status(200).json({ isLiked, likesCount: post.likes.length, post });
  } catch (error) {
    res.status(500).json({ error: "Failed to like/unlike post." });
  }
}

export async function addComment(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { id } = req.params;
    const { text } = req.body;

    if (!text || String(text).trim() === "") {
      res.status(400).json({ error: "Comment text cannot be empty." });
      return;
    }

    const result = dbStore.posts.addComment(
      id,
      req.user._id,
      req.user.username,
      req.user.profilePic,
      text.trim()
    );

    if (!result) {
      res.status(404).json({ error: "Post item not found." });
      return;
    }

    const { post, comment } = result;

    if (post.userId !== req.user._id) {
      // Send comment notification
      dbStore.notifications.create(
        req.user._id,
        req.user.username,
        req.user.profilePic,
        post.userId,
        "comment",
        `${req.user.username} commented on your post`,
        post._id
      );
    }

    res.status(201).json({ comment, post });
  } catch (error) {
    res.status(500).json({ error: "Failed to submit comment." });
  }
}

export async function addCommentReply(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { postId, commentId } = req.params;
    const { text } = req.body;

    if (!text || String(text).trim() === "") {
      res.status(400).json({ error: "Reply text cannot be empty." });
      return;
    }

    const result = dbStore.posts.addReply(
      postId,
      commentId,
      req.user._id,
      req.user.username,
      req.user.profilePic,
      text.trim()
    );

    if (!result) {
      res.status(404).json({ error: "Post or comment thread not found." });
      return;
    }

    const { post, comment, reply } = result;

    // Send comment tag reply notification to the comment owner
    if (comment.userId !== req.user._id) {
      dbStore.notifications.create(
        req.user._id,
        req.user.username,
        req.user.profilePic,
        comment.userId,
        "comment",
        `${req.user.username} replied to your comment`,
        post._id
      );
    }

    res.status(201).json({ reply, comment, post });
  } catch (error) {
    res.status(500).json({ error: "Failed to submit comment reply." });
  }
}

export async function toggleSavePost(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { id } = req.params;
    const post = dbStore.posts.findById(id);
    if (!post) {
      res.status(404).json({ error: "Post not found." });
      return;
    }

    const result = dbStore.users.savePost(req.user._id, id);
    if (!result) {
      res.status(404).json({ error: "User session not active." });
      return;
    }

    res.status(200).json({
      isSaved: result.isSaved,
      savedPosts: result.user.savedPosts
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to save/unsave post." });
  }
}

export async function getSavedPosts(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const savedIds = req.user.savedPosts || [];
    const allPosts = dbStore.posts.find();
    const savedPosts = allPosts.filter(p => savedIds.includes(p._id));

    res.status(200).json({ posts: savedPosts });
  } catch (error) {
    res.status(500).json({ error: "Failed to gather saved bookmark collection." });
  }
}
