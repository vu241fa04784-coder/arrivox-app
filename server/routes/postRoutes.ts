import { Router } from "express";
import { 
  createPost, 
  getAllPosts, 
  getPostById, 
  deletePost, 
  editPostCaption, 
  likePost, 
  addComment, 
  addCommentReply, 
  toggleSavePost, 
  getSavedPosts 
} from "../controllers/postController";
import { authMiddleware } from "../middleware/authMiddleware";
import { upload } from "../middleware/uploadMiddleware";

const router = Router();

// Feed & creation endpoints (secured)
router.post("/", authMiddleware, upload.array("images", 10), createPost);
router.get("/", authMiddleware, getAllPosts);

// Special routes first to avoid shadow conflicts with /:id
router.get("/saved", authMiddleware, getSavedPosts);
router.post("/:id/save", authMiddleware, toggleSavePost);

// Resource sub-routing
router.get("/:id", authMiddleware, getPostById);
router.delete("/:id", authMiddleware, deletePost);
router.put("/:id/caption", authMiddleware, editPostCaption);
router.post("/:id/like", authMiddleware, likePost);
router.post("/:id/comment", authMiddleware, addComment);
router.post("/:postId/comment/:commentId/reply", authMiddleware, addCommentReply);

export default router;
