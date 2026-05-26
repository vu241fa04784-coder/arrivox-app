import { Router } from "express";
import { createStory, getActiveStories, deleteStory } from "../controllers/storyController";
import { authMiddleware } from "../middleware/authMiddleware";
import { upload } from "../middleware/uploadMiddleware";

const router = Router();

router.post("/", authMiddleware, upload.single("media"), createStory);
router.get("/active", authMiddleware, getActiveStories);
router.delete("/:id", authMiddleware, deleteStory);

export default router;
