export interface User {
  _id: string;
  username: string;
  fullName?: string;
  bio: string;
  profilePic: string;
  followers: string[]; // User IDs
  following: string[]; // User IDs
  savedPosts: string[]; // Post IDs
  createdAt: string;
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
  images: string[];
  caption: string;
  likes: string[]; // User IDs
  comments: Comment[];
  createdAt: string;
}

export interface Story {
  _id: string;
  userId: string;
  username: string;
  profilePic: string;
  mediaUrl: string;
  createdAt: string;
}

export interface StoryGroup {
  userId: string;
  username: string;
  profilePic: string;
  stories: Story[];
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

export interface ChatThread {
  partner: User;
  lastMessage: Message;
  unreadCount: number;
  isOnline: boolean;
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

export interface UserProfileResponse {
  user: User;
  posts: Post[];
  stories: Story[];
  statistics: {
    postsCount: number;
    followersCount: number;
    followingCount: number;
  };
}
