import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

// Make sure the data folder exists
const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_FILE = path.join(DATA_DIR, "arr_db.json");

// Ensure files uploaded are stored locally if Cloudinary is not configured
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Interfaces echoing the MongoDB models requested
export interface User {
  _id: string;
  username: string;
  fullName?: string;
  bio: string;
  passwordHash: string;
  profilePic: string;
  followers: string[]; // User IDs
  following: string[]; // User IDs
  savedPosts: string[]; // Post IDs
  createdAt: string;

  role: "user" | "admin";
}

export interface CommentReply {
  _id: string;
  userId: string;
  username: string;
  profilePic: string;
  text: string;
  createdAt: string;
}

export interface Comment {
  _id: string;
  userId: string;
  username: string;
  profilePic: string;
  text: string;
  createdAt: string;
  replies: CommentReply[];
}

export interface Post {
  _id: string;
  userId: string;
  username: string;
  profilePic: string;
  images: string[]; // Local path or Cloudinary URL
  caption: string;
  likes: string[]; // User IDs who liked
  comments: Comment[];
  createdAt: string;
}

export interface Story {
  _id: string;
  userId: string;
  username: string;
  profilePic: string;
  mediaUrl: string;
  createdAt: string; // Will filter stories older than 24 hours
}

export interface Message {
  _id: string;
  senderId: string;
  receiverId: string;
  text: string;
  mediaUrl?: string;
  seen: boolean;
  createdAt: string;
}

export interface Notification {
  _id: string;
  senderId: string;
  senderUsername: string;
  senderProfilePic: string;
  receiverId: string;
  type: "like" | "comment" | "follow" | "message" | "story_reply";
  postId?: string;
  text: string;
  seen: boolean;
  createdAt: string;
}

interface DatabaseSchema {
  users: User[];
  posts: Post[];
  stories: Story[];
  messages: Message[];
  notifications: Notification[];
}

const initialDb: DatabaseSchema = {
  users: [],
  posts: [],
  stories: [],
  messages: [],
  notifications: []
};

// Helper to generate a random 24-character hex ID (similar to MongoDB ObjectId)
export function generateId(): string {
  return Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
}

class DBStore {
  private data: DatabaseSchema = { ...initialDb };

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        this.data = JSON.parse(raw);
        // Ensure all collections exist
        this.data.users = this.data.users || [];
        this.data.posts = this.data.posts || [];
        this.data.stories = this.data.stories || [];
        this.data.messages = this.data.messages || [];
        this.data.notifications = this.data.notifications || [];
      } else {
        this.save();
      }
    } catch (e) {
      console.error("Failed to load db.json, resetting...", e);
      this.data = { ...initialDb };
      this.save();
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to write to db.json", e);
    }
  }

  // User Operations
  get users() {
    return {
      find: () => {
        this.load();
        return this.data.users;
      },
      findById: (id: string) => {
        this.load();
        return this.data.users.find(u => u._id === id) || null;
      },
      findByUsername: (username: string) => {
        this.load();
        const normalized = username.toLowerCase().trim();
        return this.data.users.find(u => u.username.toLowerCase() === normalized) || null;
      },
      create: async (userParams: Omit<User, "_id" | "followers" | "following" | "savedPosts" | "createdAt">) => {
        this.load();
        const user: User = {
          _id: generateId(),
          ...userParams,
          followers: [],
          following: [],
          savedPosts: [],
          createdAt: new Date().toISOString()
        };
        this.data.users.push(user);
        this.save();
        return user;
      },
      update: (id: string, updates: Partial<Omit<User, "_id" | "username" | "passwordHash" | "createdAt">>) => {
        this.load();
        const index = this.data.users.findIndex(u => u._id === id);
        if (index !== -1) {
          this.data.users[index] = { ...this.data.users[index], ...updates };
          this.save();
          return this.data.users[index];
        }
        return null;
      },
      follow: (followerId: string, targetId: string) => {
        this.load();
        const follower = this.data.users.find(u => u._id === followerId);
        const target = this.data.users.find(u => u._id === targetId);

        if (follower && target) {
          // If already following, unfollow
          const followingIdx = follower.following.indexOf(targetId);
          const followerIdx = target.followers.indexOf(followerId);

          let isFollowing = false;

          if (followingIdx !== -1) {
            follower.following.splice(followingIdx, 1);
            if (followerIdx !== -1) target.followers.splice(followerIdx, 1);
          } else {
            follower.following.push(targetId);
            target.followers.push(followerId);
            isFollowing = true;
          }

          this.save();
          return { follower, target, isFollowing };
        }
        return null;
      },
      savePost: (userId: string, postId: string) => {
        this.load();
        const user = this.data.users.find(u => u._id === userId);
        if (user) {
          const idx = user.savedPosts.indexOf(postId);
          let isSaved = false;
          if (idx !== -1) {
            user.savedPosts.splice(idx, 1);
          } else {
            user.savedPosts.push(postId);
            isSaved = true;
          }
          this.save();
          return { user, isSaved };
        }
        return null;
      }
    };
  }

  // Post Operations
  get posts() {
    return {
      find: () => {
        this.load();
        // Return descending sorted by date
        return [...this.data.posts].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },
      findById: (id: string) => {
        this.load();
        return this.data.posts.find(p => p._id === id) || null;
      },
      findByUserId: (userId: string) => {
        this.load();
        return this.data.posts.filter(p => p.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },
      create: (userId: string, username: string, profilePic: string, images: string[], caption: string) => {
        this.load();
        const post: Post = {
          _id: generateId(),
          userId,
          username,
          profilePic,
          images,
          caption,
          likes: [],
          comments: [],
          createdAt: new Date().toISOString()
        };
        this.data.posts.push(post);
        this.save();
        return post;
      },
      delete: (postId: string, userId: string) => {
        this.load();
        const idx = this.data.posts.findIndex(p => p._id === postId && p.userId === userId);
        if (idx !== -1) {
          this.data.posts.splice(idx, 1);
          // Also clean up saved posts for users
          this.data.users.forEach(u => {
            const savedIdx = u.savedPosts.indexOf(postId);
            if (savedIdx !== -1) u.savedPosts.splice(savedIdx, 1);
          });
          this.save();
          return true;
        }
        return false;
      },
      updateCaption: (postId: string, userId: string, caption: string) => {
        this.load();
        const post = this.data.posts.find(p => p._id === postId && p.userId === userId);
        if (post) {
          post.caption = caption;
          this.save();
          return post;
        }
        return null;
      },
      like: (postId: string, userId: string) => {
        this.load();
        const post = this.data.posts.find(p => p._id === postId);
        if (post) {
          const idx = post.likes.indexOf(userId);
          let isLiked = false;
          if (idx !== -1) {
            post.likes.splice(idx, 1);
          } else {
            post.likes.push(userId);
            isLiked = true;
          }
          this.save();
          return { post, isLiked };
        }
        return null;
      },
      addComment: (postId: string, userId: string, username: string, profilePic: string, text: string) => {
        this.load();
        const post = this.data.posts.find(p => p._id === postId);
        if (post) {
          const comment: Comment = {
            _id: generateId(),
            userId,
            username,
            profilePic,
            text,
            createdAt: new Date().toISOString(),
            replies: []
          };
          post.comments.push(comment);
          this.save();
          return { post, comment };
        }
        return null;
      },
      addReply: (postId: string, commentId: string, userId: string, username: string, profilePic: string, text: string) => {
        this.load();
        const post = this.data.posts.find(p => p._id === postId);
        if (post) {
          const comment = post.comments.find(c => c._id === commentId);
          if (comment) {
            const reply: CommentReply = {
              _id: generateId(),
              userId,
              username,
              profilePic,
              text,
              createdAt: new Date().toISOString()
            };
            comment.replies.push(reply);
            this.save();
            return { post, comment, reply };
          }
        }
        return null;
      }
    };
  }

  // Story Operations
  get stories() {
    return {
      findActive: () => {
        this.load();
        const limitTime = Date.now() - 24 * 60 * 60 * 1000;
        // Auto-expire check: clean out older than 24 hours, update persistence, and return active
        const oldStoriesCount = this.data.stories.length;
        this.data.stories = this.data.stories.filter(s => new Date(s.createdAt).getTime() >= limitTime);
        if (this.data.stories.length !== oldStoriesCount) {
          this.save();
        }
        // Group by user
        return this.data.stories;
      },
      create: (userId: string, username: string, profilePic: string, mediaUrl: string) => {
        this.load();
        const story: Story = {
          _id: generateId(),
          userId,
          username,
          profilePic,
          mediaUrl,
          createdAt: new Date().toISOString()
        };
        this.data.stories.push(story);
        this.save();
        return story;
      },
      delete: (storyId: string, userId: string) => {
        this.load();
        const initialLength = this.data.stories.length;
        this.data.stories = this.data.stories.filter(s => !(s._id === storyId && s.userId === userId));
        const deleted = this.data.stories.length < initialLength;
        if (deleted) {
          this.save();
        }
        return deleted;
      }
    };
  }

  // Message Operations
  get messages() {
    return {
      findByUsers: (user1: string, user2: string) => {
        this.load();
        return this.data.messages
          .filter(m => (m.senderId === user1 && m.receiverId === user2) || (m.senderId === user2 && m.receiverId === user1))
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      },
      create: (senderId: string, receiverId: string, text: string, mediaUrl?: string) => {
        this.load();
        const msg: Message = {
          _id: generateId(),
          senderId,
          receiverId,
          text,
          mediaUrl,
          seen: false,
          createdAt: new Date().toISOString()
        };
        this.data.messages.push(msg);
        this.save();
        return msg;
      },
      markAsSeen: (senderId: string, receiverId: string) => {
        this.load();
        let changed = false;
        this.data.messages.forEach(m => {
          if (m.senderId === senderId && m.receiverId === receiverId && !m.seen) {
            m.seen = true;
            changed = true;
          }
        });
        if (changed) this.save();
        return true;
      },
      getLastMessagesSummary: (userId: string) => {
        this.load();
        // Return list of other users this user has chatted with plus their latest message
        const chatMap = new Map<string, Message>();
        this.data.messages.forEach(m => {
          if (m.senderId === userId || m.receiverId === userId) {
            const partner = m.senderId === userId ? m.receiverId : m.senderId;
            const current = chatMap.get(partner);
            if (!current || new Date(m.createdAt).getTime() > new Date(current.createdAt).getTime()) {
              chatMap.set(partner, m);
            }
          }
        });
        return Array.from(chatMap.entries()).map(([partnerId, msg]) => ({
          partnerId,
          lastMessage: msg
        }));
      }
    };
  }

  // Notification Operations
  get notifications() {
    return {
      findByUser: (userId: string) => {
        this.load();
        return [...this.data.notifications]
          .filter(n => n.receiverId === userId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },
      create: (
        senderId: string,
        senderUsername: string,
        senderProfilePic: string,
        receiverId: string,
        type: Notification["type"],
        text: string,
        postId?: string
      ) => {
        this.load();
        // Prevent notifications to oneself unless message
        if (senderId === receiverId) return null;

        const notif: Notification = {
          _id: generateId(),
          senderId,
          senderUsername,
          senderProfilePic,
          receiverId,
          type,
          postId,
          text,
          seen: false,
          createdAt: new Date().toISOString()
        };
        this.data.notifications.push(notif);
        this.save();
        return notif;
      },
      markAllSeen: (userId: string) => {
        this.load();
        let changed = false;
        this.data.notifications.forEach(n => {
          if (n.receiverId === userId && !n.seen) {
            n.seen = true;
            changed = true;
          }
        });
        if (changed) this.save();
        return true;
      }
    };
  }
}

export const dbStore = new DBStore();
