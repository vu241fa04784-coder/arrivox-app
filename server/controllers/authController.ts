import { Response } from "express";
import bcrypt from "bcryptjs";
import { dbStore, generateId } from "../dbStore";
import { AuthRequest, generateToken } from "../middleware/authMiddleware";
import { uploadToCloud } from "../middleware/uploadMiddleware";

export async function register(req: any, res: Response) {
  try {
    const { username, password, fullName, bio } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "Username and password are required." });
      return;
    }

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3) {
      res.status(400).json({ error: "Username must be at least 3 characters long." });
      return;
    }

    const existing = dbStore.users.findByUsername(trimmedUsername);
    if (existing) {
      res.status(400).json({ error: "Username already taken." });
      return;
    }

    // Default modern gradient colors avatar or generic icon
    const defaultProfilePics = [
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80"
    ];
    const defaultPic = defaultProfilePics[Math.floor(Math.random() * defaultProfilePics.length)];

    let finalProfilePic = defaultPic;
    if (req.file) {
      finalProfilePic = await uploadToCloud(req.file);
    }

    // Encrypt password using pure-JS bcrypt
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const user = await dbStore.users.create({
      username: trimmedUsername,
      fullName: fullName || trimmedUsername,
      bio: bio || "Arrivox User",
      passwordHash,
      profilePic: finalProfilePic
    });

    const token = generateToken(user._id);

    // Filter sensitive fields
    const { passwordHash: _, ...safeUser } = user;
    res.status(201).json({ user: safeUser, token });
  } catch (err: any) {
    console.error("Registration error:", err);
    res.status(500).json({ error: "An error occurred during registration. Please check inputs." });
  }
}

export async function login(req: any, res: Response) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: "Username and password are required." });
      return;
    }

    let user = dbStore.users.findByUsername(username);
    
    // Friendly fallback: If username didn't match, check if fullName is an exact case-insensitive match
    if (!user) {
      const normalizedQuery = username.toLowerCase().trim();
      const allUsers = dbStore.users.find();
      user = allUsers.find(u => 
        u.fullName && u.fullName.toLowerCase().trim() === normalizedQuery
      ) || null;
    }

    if (!user) {
      res.status(400).json({ 
        error: "Invalid username or password. If you haven't created an account with this name/handle yet, please tap 'Sign Up' above to register first." 
      });
      return;
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      res.status(400).json({ 
        error: "Invalid username or password. Please verify your password key." 
      });
      return;
    }

    const token = generateToken(user._id);

    // Filter sensitive fields
    const { passwordHash: _, ...safeUser } = user;
    res.status(200).json({ user: safeUser, token });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "An error occurred during login." });
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    const { passwordHash: _, ...safeUser } = req.user;
    res.status(200).json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: "Failed to reload user session." });
  }
}

export async function editProfile(req: any, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { fullName, bio } = req.body;
    let profilePic = req.user.profilePic;

    if (req.file) {
      profilePic = await uploadToCloud(req.file);
    }

    const updatedUser = dbStore.users.update(req.user._id, {
      fullName: fullName !== undefined ? fullName : req.user.fullName,
      bio: bio !== undefined ? bio : req.user.bio,
      profilePic
    });

    if (!updatedUser) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    // Refresh post ownership details in existing posts (denormalization synchronization)
    dbStore.posts.find().forEach(post => {
      let isChanged = false;
      if (post.userId === req.user._id) {
        post.profilePic = profilePic;
        if (fullName) post.username = req.user.username; // keep username normalized
        isChanged = true;
      }
      post.comments.forEach(c => {
        if (c.userId === req.user._id) {
          c.profilePic = profilePic;
          isChanged = true;
        }
        c.replies.forEach(r => {
          if (r.userId === req.user._id) {
            r.profilePic = profilePic;
            isChanged = true;
          }
        });
      });
    });

    const { passwordHash: _, ...safeUser } = updatedUser;
    res.status(200).json({ user: safeUser });
  } catch (err) {
    console.error("Profile update error:", err);
    res.status(500).json({ error: "An error occurred updating the profile." });
  }
}

export async function getProfile(req: any, res: Response) {
  try {
    const { idOrUsername } = req.params;
    let targetUser = dbStore.users.findById(idOrUsername);

    if (!targetUser) {
      targetUser = dbStore.users.findByUsername(idOrUsername);
    }

    if (!targetUser) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const posts = dbStore.posts.findByUserId(targetUser._id);
    const activeStories = dbStore.stories.findActive().filter(s => s.userId === targetUser!._id);

    const { passwordHash: _, ...safeUser } = targetUser;
    res.status(200).json({
      user: safeUser,
      posts,
      stories: activeStories,
      statistics: {
        postsCount: posts.length,
        followersCount: targetUser.followers.length,
        followingCount: targetUser.following.length
      }
    });
  } catch (err) {
    res.status(500).json({ error: "Error retrieving profile data." });
  }
}

export async function followUser(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }

    const { id } = req.params;
    if (req.user._id === id) {
      res.status(400).json({ error: "You cannot follow yourself." });
      return;
    }

    const followResult = dbStore.users.follow(req.user._id, id);
    if (!followResult) {
      res.status(404).json({ error: "Target user not found" });
      return;
    }

    const { follower, target, isFollowing } = followResult;

    if (isFollowing) {
      // Create follow notification
      dbStore.notifications.create(
        req.user._id,
        req.user.username,
        req.user.profilePic,
        target._id,
        "follow",
        `${req.user.username} started following you`
      );
    }

    res.status(200).json({
      isFollowing,
      followingCount: follower.following.length,
      followersCount: target.followers.length,
      targetUser: {
        _id: target._id,
        username: target.username,
        profilePic: target.profilePic,
        followers: target.followers,
        following: target.following
      }
    });
  } catch (err) {
    res.status(500).json({ error: "An error occurred with the follow/unfollow request." });
  }
}

export async function searchUsers(req: any, res: Response) {
  try {
    const { query } = req.query;
    if (!query) {
      res.status(200).json({ users: [] });
      return;
    }

    const lowercaseQuery = String(query).toLowerCase().trim();
    const allUsers = dbStore.users.find();
    
    // Filter matching usernames or full names
    const results = allUsers
      .filter(u => 
        u.username.toLowerCase().includes(lowercaseQuery) || 
        (u.fullName && u.fullName.toLowerCase().includes(lowercaseQuery))
      )
      .map(({ passwordHash: _, ...u }) => u);

    res.status(200).json({ users: results });
  } catch (err) {
    res.status(500).json({ error: "Failed to search users." });
  }
}

// Recommended suggested users to follow
export async function getSuggestedUsers(req: AuthRequest, res: Response) {
  try {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized access" });
      return;
    }
    
    const allUsers = dbStore.users.find();
    const myId = req.user._id;
    const following = req.user.following || [];

    // Filter out users I'm already following and myself
    const suggestions = allUsers
      .filter(u => u._id !== myId && !following.includes(u._id))
      .slice(0, 5)
      .map(({ passwordHash: _, ...u }) => u);

    res.status(200).json({ users: suggestions });
  } catch (err) {
    res.status(500).json({ error: "Failed to retrieve suggestions." });
  }
}
