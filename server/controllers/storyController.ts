import { Response } from "express";
import { dbStore } from "../dbStore";
import { AuthRequest } from "../middleware/authMiddleware";
import { uploadToCloud } from "../middleware/uploadMiddleware";

export async function createStory(req: any, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: "Story file upload (image or video) is required." });
      return;
    }

    const mediaUrl = await uploadToCloud(req.file);
    const story = dbStore.stories.create(
      req.user._id,
      req.user.username,
      req.user.profilePic,
      mediaUrl
    );

    res.status(201).json({ message: "Story shared successfully.", story });
  } catch (error) {
    console.error("Story creation error:", error);
    res.status(500).json({ error: "An error occurred sharing this story." });
  }
}

export async function getActiveStories(req: AuthRequest, res: Response) {
  try {
    const list = dbStore.stories.findActive();

    // Group stories by user (userId)
    const groupedMap = new Map<string, {
      userId: string;
      username: string;
      profilePic: string;
      stories: typeof list;
    }>();

    list.forEach(story => {
      const existingObj = groupedMap.get(story.userId);
      if (existingObj) {
        existingObj.stories.push(story);
      } else {
        groupedMap.set(story.userId, {
          userId: story.userId,
          username: story.username,
          profilePic: story.profilePic,
          stories: [story]
        });
      }
    });

    // Make sure current user's profile is highlighted if they have active stories, sorted nicely
    const aggregated = Array.from(groupedMap.values());

    res.status(200).json({ groups: aggregated });
  } catch (error) {
    res.status(500).json({ error: "Error retrieving active stories feed." });
  }
}

export async function deleteStory(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { id } = req.params;
    const success = dbStore.stories.delete(id, req.user._id);

    if (!success) {
      res.status(403).json({ error: "Unauthorized. Story not found or owned by another user." });
      return;
    }

    res.status(200).json({ success: true, message: "Story deleted successfully." });
  } catch (error) {
    res.status(500).json({ error: "An error occurred while deleting the story." });
  }
}

