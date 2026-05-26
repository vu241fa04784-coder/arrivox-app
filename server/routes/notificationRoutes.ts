import { Router } from "express";
import { getNotifications, markNotificationsAsSeen } from "../controllers/notificationController";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();

router.get("/", authMiddleware, getNotifications);
router.post("/seen", authMiddleware, markNotificationsAsSeen);

export default router;
