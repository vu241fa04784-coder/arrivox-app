import { Router } from "express";
import { sendMessage, getMessages, getChatsSummary } from "../controllers/messageController";
import { authMiddleware } from "../middleware/authMiddleware";
import { upload } from "../middleware/uploadMiddleware";

const router = Router();

router.get("/chats", authMiddleware, getChatsSummary);
router.get("/log/:partnerId", authMiddleware, getMessages);
router.post("/send", authMiddleware, upload.single("media"), sendMessage);

export default router;
