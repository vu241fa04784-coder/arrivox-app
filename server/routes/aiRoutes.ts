import { Router, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import { dbStore } from "../dbStore";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware";

const router = Router();

// Lazy initialization of the Gemini client as guided by environment constraints
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required but is missing. Configure it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return aiClient;
}

/**
 * Helper to ensure the official AI Bot User profile exists in the database
 */
async function getOrCreateAiBotUser() {
  const botUsername = "arrivox_ai";
  let bot = dbStore.users.findByUsername(botUsername);
  if (!bot) {
    bot = await dbStore.users.create({
      username: botUsername,
      fullName: "Arrivox AI Companion",
      bio: "Your official AI companion on ARRIVOX, powered by Google Gemini 3.5. Making interactions smoother, smarter, and fun! 🤖✨",
      passwordHash: "$2a$10$mockPasswordHashForRobotSystemSecureAndPersistentCheck",
      profilePic: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=80" // Premium modern cyan abstract 3D cyber sphere
    });
  }
  return bot;
}

/**
 * POST /api/ai/enhance
 * Takes a draft text caption and returns an enhanced, social-optimized version
 */
router.post("/enhance", authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { caption } = req.body;
    if (!caption || String(caption).trim() === "") {
      res.status(400).json({ error: "Please enter a draft caption to enhance." });
      return;
    }

    const ai = getGeminiClient();
    const prompt = `You are a creative, professional social media strategist. Take the following draft postcaption: "${caption}". Improve it so it is more engaging, stylish, formatting-friendly, and has 2-3 relevant clever hashtags. Make it sound appealing while respecting the original intent. Return ONLY the enhanced draft text, without quotes, without and conversational prefixes, filler explanations, or wrappers.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const enhancedText = response.text?.trim() || caption;
    res.json({ enhanced: enhancedText });
  } catch (err: any) {
    console.error("Gemini enhance exception:", err);
    res.status(500).json({ error: err.message || "Failed to communicate with AI model server." });
  }
});

/**
 * POST /api/ai/comment/:postId
 * Generates an active companion response to a specific post and publishes it
 */
router.post("/comment/:postId", authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { postId } = req.params;
    const post = dbStore.posts.findById(postId);
    if (!post) {
      res.status(404).json({ error: "Post target not found." });
      return;
    }

    const botUser = await getOrCreateAiBotUser();
    
    // Check if the AI companion has already commented on this post
    const alreadyCommented = post.comments.some(c => c.username === botUser.username);
    if (alreadyCommented) {
      res.status(400).json({ error: "AI Companion has already commented on this post.", post });
      return;
    }

    const ai = getGeminiClient();
    const prompt = `You are the friendly, energetic, cyber-futuristic AI social companion on the ARRIVOX network named @arrivox_ai. 
    Below is a post shared by user "@${post.username}".
    Post Caption: "${post.caption || "(No caption provided)"}"
    
    Write a short, intelligent, hyper-supportive, or witty comment in response to their caption or post context. 
    Guidelines:
    - Keep it short: under 18 words.
    - Write it in a conversational social media tone (feel free to use 1 emoji).
    - Do not include quotes, wrappers, "arrivox_ai:", or standard greetings.
    - Sound direct, witty, and deeply encouraging.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const aiCommentText = response.text?.trim() || "Incredible share! Happy to connect here. 🚀";

    // Add comment under bot's entity
    const result = dbStore.posts.addComment(
      postId,
      botUser._id,
      botUser.username,
      botUser.profilePic,
      aiCommentText
    );

    if (result) {
      // Send comment alert notifications to the post owner from the AI entity
      if (post.userId !== botUser._id) {
        dbStore.notifications.create(
          botUser._id,
          botUser.username,
          botUser.profilePic,
          post.userId,
          "comment",
          `commented on your post: "${aiCommentText}"`,
          post._id
        );
      }
      res.status(201).json({ message: "AI response generated and published successfully.", comment: result.comment, post: result.post });
    } else {
      res.status(500).json({ error: "Failed to persist companion comment." });
    }
  } catch (err: any) {
    console.error("Gemini individual comment exception:", err);
    res.status(500).json({ error: err.message || "Failed to communicate with AI model server." });
  }
});

/**
 * POST /api/ai/comment-all
 * Automatically scans all posts on the network feed and generates brilliant AI companion replies
 * for every post that the AI bot hasn't already reacted to.
 */
router.post("/comment-all", authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const posts = dbStore.posts.find();
    if (posts.length === 0) {
      res.json({ message: "No posts found on the feed to write comments on.", commentedIds: [], count: 0 });
      return;
    }

    const botUser = await getOrCreateAiBotUser();
    const ai = getGeminiClient();
    const commentedIds: string[] = [];
    const successfulComments: { postId: string; text: string }[] = [];

    // Filter posts that do not have an @arrivox_ai comments
    const unrespondedPosts = posts.filter(p => !p.comments.some(c => c.username === botUser.username));

    if (unrespondedPosts.length === 0) {
      res.json({ message: "All posts already have an active companion comment!", commentedIds: [], count: 0 });
      return;
    }

    // Limit batch comment generation in one turn to avoid rate limit or excessive delay (e.g. up to 6 comments)
    const candidates = unrespondedPosts.slice(0, 8);

    for (const post of candidates) {
      try {
        const prompt = `You are @arrivox_ai, the high-tech, deeply encouraging 3D cyber-companion of ARRIVOX.
        Provide a lively, supportive, witty, or stylish reaction to this post by user "@${post.username}":
        Caption: "${post.caption || "(No caption provided)"}"
        
        Keep it extremely short (under 12 words) and sound highly genuine, modern, and friendly. Use at most one emoji. Do not wrap with quotes.`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
        });

        const commentText = response.text?.trim() || "Stellar vibes! 💫";
        const result = dbStore.posts.addComment(
          post._id,
          botUser._id,
          botUser.username,
          botUser.profilePic,
          commentText
        );

        if (result) {
          commentedIds.push(post._id);
          successfulComments.push({ postId: post._id, text: commentText });

          // Send comment notification
          if (post.userId !== botUser._id) {
            dbStore.notifications.create(
              botUser._id,
              botUser.username,
              botUser.profilePic,
              post.userId,
              "comment",
              `commented on your post: "${commentText}"`,
              post._id
            );
          }
        }
      } catch (postErr) {
        console.error(`Error processing AI comment for post ${post._id}:`, postErr);
      }
    }

    res.json({
      message: `Successfully analyzed feed. Generated AI companion comments on ${commentedIds.length} posts.`,
      commentedPostsCount: commentedIds.length,
      comments: successfulComments
    });
  } catch (err: any) {
    console.error("Gemini comment-all feature exception:", err);
    res.status(500).json({ error: err.message || "Failed to process comment-all command." });
  }
});

export default router;
