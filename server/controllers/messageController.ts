import { Response } from "express";
import { dbStore, Message } from "../dbStore";
import { AuthRequest } from "../middleware/authMiddleware";
import { uploadToCloud } from "../middleware/uploadMiddleware";

export async function sendMessage(req: any, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { receiverId, text } = req.body;
    if (!receiverId) {
      res.status(400).json({ error: "Receiver ID is required." });
      return;
    }

    if ((!text || String(text).trim() === "") && !req.file) {
      res.status(400).json({ error: "Message must contain text content or an image attachment." });
      return;
    }

    const targetUser = dbStore.users.findById(receiverId);
    if (!targetUser) {
      res.status(404).json({ error: "Receiver user not found." });
      return;
    }

    let mediaUrl: string | undefined = undefined;
    if (req.file) {
      mediaUrl = await uploadToCloud(req.file);
    }

    const message = dbStore.messages.create(
      req.user._id,
      receiverId,
      (text || "").trim(),
      mediaUrl
    );

    // Create a message notification for target user
    dbStore.notifications.create(
      req.user._id,
      req.user.username,
      req.user.profilePic,
      receiverId,
      "message",
      `New message from ${req.user.username}: ${text ? (text.length > 30 ? text.substring(0, 30) + "..." : text) : "sent an image"}`,
      message._id
    );

    res.status(201).json({ message });
  } catch (error) {
    console.error("Message send error:", error);
    res.status(500).json({ error: "Failed to dispatch message." });
  }
}

export async function getMessages(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { partnerId } = req.params;
    
    // Fetch logs
    const list = dbStore.messages.findByUsers(req.user._id, partnerId);
    
    // Mark messages sent by partner to me as SEEN
    dbStore.messages.markAsSeen(partnerId, req.user._id);

    res.status(200).json({ messages: list });
  } catch (error) {
    res.status(500).json({ error: "Error retrieving message logs." });
  }
}

export async function getChatsSummary(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const summaries = dbStore.messages.getLastMessagesSummary(req.user._id);
    const result = summaries.map(s => {
      const partner = dbStore.users.findById(s.partnerId);
      if (!partner) return null;

      // Unread count: messages where sender is partner and receiver is me and seen is false
      const chatLogs = dbStore.messages.findByUsers(req.user._id, s.partnerId);
      const unreadCount = chatLogs.filter(m => m.senderId === s.partnerId && m.receiverId === req.user?._id && !m.seen).length;

      // Online status simulation (e.g. users active or just mock true/false based on username length or ID)
      const isOnline = s.partnerId.charCodeAt(0) % 2 === 0; // consistent determinism for realistic feel

      const { passwordHash: _, ...safePartner } = partner;
      return {
        partner: safePartner,
        lastMessage: s.lastMessage,
        unreadCount,
        isOnline
      };
    }).filter(Boolean);

    res.status(200).json({ chats: result });
  } catch (error) {
    res.status(500).json({ error: "Failed to assemble chat inboxes." });
  }
}
