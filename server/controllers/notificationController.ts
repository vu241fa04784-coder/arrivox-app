import { Response } from "express";
import { dbStore } from "../dbStore";
import { AuthRequest } from "../middleware/authMiddleware";

export async function getNotifications(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const list = dbStore.notifications.findByUser(req.user._id);
    res.status(200).json({ notifications: list });
  } catch (error) {
    res.status(500).json({ error: "Failed to gather notifications." });
  }
}

export async function markNotificationsAsSeen(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    dbStore.notifications.markAllSeen(req.user._id);
    res.status(200).json({ success: true, message: "All notifications cleared/seen." });
  } catch (error) {
    res.status(500).json({ error: "Failed to mark notifications seen." });
  }
}
