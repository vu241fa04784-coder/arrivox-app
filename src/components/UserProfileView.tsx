import React, { useState, useEffect, useRef } from "react";
import { User, Post, Story } from "../types";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { 
  Grid, 
  Bookmark, 
  Settings, 
  Edit, 
  Clock, 
  UserCheck, 
  UserPlus, 
  FileText, 
  Heart, 
  MessageCircle, 
  Sparkles,
  Camera,
  LogOut,
  ChevronLeft,
  X,
  Loader2
} from "lucide-react";
import { PostCard } from "./PostCard";

interface UserProfileViewProps {
  idOrUsername: string; // userId or username
  onBackToFeed?: () => void;
  onNavigateToUser?: (username: string) => void;
  onRefreshFeed?: () => void;
  onStartChat?: (partner: User) => void;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  idOrUsername,
  onBackToFeed,
  onNavigateToUser,
  onRefreshFeed,
  onStartChat
}) => {
  const { user: currentUser, logout, refreshUser } = useAuth();
  
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [stats, setStats] = useState<{ postsCount: number; followersCount: number; followingCount: number }>({
    postsCount: 0,
    followersCount: 0,
    followingCount: 0
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"posts" | "saved">("posts");
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [loadingSaved, setLoadingSaved] = useState<boolean>(false);

  // Edit states
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editFullName, setEditFullName] = useState<string>("");
  const [editBio, setEditBio] = useState<string>("");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editPreview, setEditPreview] = useState<string | null>(null);
  const [updating, setUpdating] = useState<boolean>(false);

  // Focus single post modal
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isMyProfile = currentUser ? currentUser.username === idOrUsername || currentUser._id === idOrUsername : false;

  useEffect(() => {
    fetchProfile();
  }, [idOrUsername]);

  useEffect(() => {
    if (activeTab === "saved" && isMyProfile) {
      fetchSavedPosts();
    }
  }, [activeTab]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await api.auth.getProfile(idOrUsername);
      setProfileUser(res.user);
      setPosts(res.posts);
      setStories(res.stories || []);
      setStats(res.statistics);

      // Prepopulate edit forms
      setEditFullName(res.user.fullName || "");
      setEditBio(res.user.bio || "");
    } catch (err) {
      console.error("Error drawing user profile details:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedPosts = async () => {
    setLoadingSaved(true);
    try {
      const res = await api.posts.getSaved();
      setSavedPosts(res.posts);
    } catch (err) {
      console.error("Error fetching bookmarks:", err);
    } finally {
      setLoadingSaved(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!profileUser) return;
    try {
      const res = await api.auth.followUser(profileUser._id);
      
      // Patch stats state dynamically for instant UI feeling.
      setStats((prev) => ({
        ...prev,
        followersCount: res.followersCount
      }));

      // Update current user followers list
      await refreshUser();
      
      // Reload profile to confirm lists
      await fetchProfile();
      if (onRefreshFeed) onRefreshFeed();
    } catch (err) {
      console.error("Follow toggling failed:", err);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setEditFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const fd = new FormData();
      fd.append("fullName", editFullName);
      fd.append("bio", editBio);
      if (editFile) {
        fd.append("profilePic", editFile);
      }

      await api.auth.updateProfile(fd);
      setIsEditing(false);
      setEditPreview(null);
      setEditFile(null);
      
      // Refresh Auth Context
      await refreshUser();
      // Reload profile
      await fetchProfile();
      
      if (onRefreshFeed) onRefreshFeed();
    } catch (err) {
      console.error("Profile updates failed:", err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-32">
        <Loader2 className="w-10 h-10 text-indigo-505 animate-spin" />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="p-8 text-center bg-[#111116] rounded-2xl border border-zinc-805 text-zinc-400">
        <p className="font-mono italic">Creator profile not found on ARRIVOX.</p>
        {onBackToFeed && (
          <button 
            onClick={onBackToFeed}
            className="mt-4 px-4 py-2 bg-zinc-800 text-white rounded-xl text-xs hover:bg-zinc-700 cursor-pointer"
          >
            Back to Feed
          </button>
        )}
      </div>
    );
  }

  const isFollowing = currentUser?.following.includes(profileUser._id);

  return (
    <div className="space-y-6">
      
      {/* 1. HEADER HERO FRAME */}
      <div className="bg-[#12121a]/90 border-2 border-zinc-c00/80 rounded-2xl p-6 shadow-[0_15px_30px_rgba(0,0,0,0.5)] relative">
        
        {/* Glow accent */}
        <div className="absolute top-0 right-1/4 w-32 h-1 bg-gradient-to-r from-indigo-500 to-purple-600 blur-sm"></div>

        {isEditing ? (
          /* Profile edit inline sheet */
          <form onSubmit={handleUpdateProfile} className="space-y-4 animate-[fadeIn_0.2s_ease-out]">
            <h3 className="text-sm text-zinc-200 font-extrabold pb-2 border-b border-zinc-805 uppercase font-mono tracking-wider">
              Tweak Arrivox Identifier
            </h3>
            
            <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-6 py-2">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-20 h-20 rounded-full border-2 border-dashed border-zinc-700 bg-black/40 flex items-center justify-center cursor-pointer overflow-hidden relative group shrink-0"
              >
                {editPreview || profileUser.profilePic ? (
                  <img src={editPreview || profileUser.profilePic} className="w-full h-full object-cover" />
                ) : (
                  <Camera className="w-6 h-6 text-zinc-500" />
                )}
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                  <Camera className="w-4 h-4 text-white" />
                </div>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageSelect} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>

              <div className="flex-1 w-full space-y-3 text-xs">
                <div>
                  <label className="text-[10px] text-zinc-400 font-medium font-mono uppercase mb-1 block">Full Display Name</label>
                  <input
                    type="text"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500 font-mono"
                    placeholder="Sreeram A."
                  />
                </div>
                <div>
                  <label className="text-[10px] text-zinc-400 font-medium font-mono uppercase mb-1 block">Bio Slogan</label>
                  <textarea
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-black/40 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500 font-sans resize-none"
                    rows={2}
                    placeholder="We code antiair projects..."
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2.5 pt-2 border-t border-zinc-805/40 text-xs">
              <button
                type="button"
                onClick={() => { setIsEditing(false); setEditPreview(null); }}
                className="px-4 py-2 border border-zinc-800 text-zinc-400 hover:text-white rounded-xl transition-all cursor-pointer font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updating}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 border-b-2 border-indigo-700 active:border-b-0 active:translate-y-0.5 text-white hover:brightness-110 font-extrabold cursor-pointer transition-all flex items-center space-x-1"
              >
                {updating ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Commit Changes</span>}
              </button>
            </div>
          </form>
        ) : (
          /* Profile Details Standard View */
          <div className="flex flex-col md:flex-row items-center md:items-start text-center md:text-left md:justify-between space-y-4 md:space-y-0 md:space-x-6">
            
            {/* Avatar Snap with Gradient Rim */}
            <div className="relative shrink-0">
              <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-fuchsia-500 via-purple-500 to-amber-500 shadow-[0_0_15px_rgba(168,85,247,0.3)]">
                <img 
                  src={profileUser.profilePic} 
                  alt={profileUser.username} 
                  className="w-full h-full object-cover rounded-full border border-black" 
                />
              </div>
              {stories.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-gradient-to-r from-amber-500 to-rose-500 px-2 py-0.5 rounded-full text-[9px] font-extrabold text-white uppercase font-mono shadow border border-black animate-pulse">
                  STORY LIVE
                </span>
              )}
            </div>

            {/* Middle Identity Block */}
            <div className="flex-1 space-y-3.5">
              <div>
                <h2 className="text-2xl font-black text-white font-mono tracking-tight flex items-center justify-center md:justify-start space-x-1.5">
                  <span>@{profileUser.username}</span>
                  <Sparkles className="w-5.5 h-5.5 text-indigo-400" />
                </h2>
                <div className="text-xs text-indigo-400 font-mono mt-0.5 font-bold">
                  {profileUser.fullName || "Arrivox Network Member"}
                </div>
              </div>

              {/* Bio block */}
              <p className="text-zinc-400 text-xs leading-relaxed max-w-md font-sans">
                {profileUser.bio || "This Arrivox partner supports offline encryption parameters and zero tracker guidelines."}
              </p>

              {/* Stats Counters (Instagram standard) */}
              <div className="grid grid-cols-3 gap-4 border-t border-b border-zinc-800/40 py-2.5 max-w-sm mx-auto md:mx-0">
                <div className="text-center md:text-left">
                  <div className="text-sm font-extrabold text-white font-mono">{stats.postsCount}</div>
                  <div className="text-[10px] text-zinc-550 uppercase tracking-wider font-bold">Posts</div>
                </div>
                <div className="text-center md:text-left">
                  <div className="text-sm font-extrabold text-white font-mono">{stats.followersCount}</div>
                  <div className="text-[10px] text-zinc-550 uppercase tracking-wider font-bold">Followers</div>
                </div>
                <div className="text-center md:text-left">
                  <div className="text-sm font-extrabold text-white font-mono">{stats.followingCount}</div>
                  <div className="text-[10px] text-zinc-550 uppercase tracking-wider font-bold">Following</div>
                </div>
              </div>
            </div>

            {/* Right Control Actions Column (Edit/Follow/Logout) */}
            <div className="flex md:flex-col space-x-2 md:space-x-0 md:space-y-2.5 shrink-0 select-none">
              {isMyProfile ? (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center space-x-1.5 text-xs px-4 py-2 border-2 border-zinc-800 hover:border-indigo-500 bg-zinc-900/60 text-zinc-200 hover:text-indigo-400 rounded-xl transition-all cursor-pointer font-bold"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    onClick={logout}
                    className="flex items-center space-x-1.5 text-xs px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl transition-all cursor-pointer font-bold"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </button>
                </>
              ) : (
                currentUser && (
                  <div className="flex flex-row md:flex-col items-stretch space-x-2 md:space-x-0 md:space-y-2 shrink-0">
                    <button
                      onClick={handleFollowToggle}
                      className={`flex items-center justify-center space-x-1.5 text-xs px-5 py-2 rounded-xl font-extrabold cursor-pointer border shadow transition-all ${
                        isFollowing
                          ? "bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700"
                          : "bg-gradient-to-r from-zinc-800 to-zinc-900 border border-zinc-700 text-white font-mono active:translate-y-0.5"
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Unfollow</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                    {onStartChat && (
                      <button
                        onClick={() => onStartChat(profileUser)}
                        className="flex items-center justify-center space-x-1.5 text-xs px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-650 hover:brightness-110 border-b-2 border-indigo-750 active:border-b-0 active:translate-y-0.5 text-white rounded-xl font-extrabold transition-all cursor-pointer shadow-[0_4px_12px_rgba(99,102,241,0.2)]"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Message</span>
                      </button>
                    )}
                  </div>
                )
              )}
            </div>

          </div>
        )}

      </div>

      {/* 2. SUB TAB SELECTORS (Grid Posts / Bookmarked Posts) */}
      <div className="flex border-b border-zinc-800">
        <button
          onClick={() => setActiveTab("posts")}
          className={`flex items-center space-x-2 px-6 py-3.5 border-b-2 text-xs font-bold font-mono uppercase tracking-widest cursor-pointer transition-all ${
            activeTab === "posts" 
              ? "border-indigo-501 text-white bg-indigo-500/5" 
              : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Grid Posts</span>
        </button>

        {isMyProfile && (
          <button
            onClick={() => setActiveTab("saved")}
            className={`flex items-center space-x-2 px-6 py-3.5 border-b-2 text-xs font-bold font-mono uppercase tracking-widest cursor-pointer transition-all ${
              activeTab === "saved" 
                ? "border-amber-501 text-white bg-amber-500/5" 
                : "border-transparent text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Saved Bookmarks</span>
          </button>
        )}
      </div>

      {/* 3. BENTO POST GRID DISPLAYS */}
      {activeTab === "posts" ? (
        posts.length === 0 ? (
          <div className="p-16 text-center bg-[#111116] rounded-2xl border border-zinc-805 text-zinc-500 font-mono text-xs">
            No ARRIVOX posts submitted yet by this user ID.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {posts.map((post) => (
              <div 
                key={post._id}
                onClick={() => setSelectedPost(post)}
                className="aspect-square bg-zinc-950 border border-zinc-850 rounded-xl overflow-hidden cursor-pointer relative group transition-all hover:scale-[1.02] shadow"
              >
                {post.images[0]?.endsWith(".mp4") || post.images[0]?.endsWith(".mov") || post.images[0]?.endsWith(".webm") ? (
                  <video src={post.images[0]} className="w-full h-full object-cover pointer-events-none" />
                ) : (
                  <img src={post.images[0]} alt="Post grid snap" className="w-full h-full object-cover" />
                )}
                
                {/* Overlying hover mask showing Likes/Comments stats */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center space-x-4 transition-opacity text-white text-xs select-none">
                  <div className="flex items-center space-x-1">
                    <Heart className="w-4.5 h-4.5 text-rose-500 fill-rose-500" />
                    <span className="font-bold font-mono">{post.likes.length}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <MessageCircle className="w-4.5 h-4.5 text-indigo-400 fill-indigo-400" />
                    <span className="font-bold font-mono">{post.comments.length}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* SAVED BOOKMARKS TAB */
        loadingSaved ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-7 h-7 text-amber-500 animate-spin" />
          </div>
        ) : savedPosts.length === 0 ? (
          <div className="p-16 text-center bg-[#111116] rounded-2xl border border-zinc-805 text-zinc-500 font-mono text-xs">
            No saved/safekeep bookmarks stored yet.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {savedPosts.map((post) => (
              <div 
                key={post._id}
                onClick={() => setSelectedPost(post)}
                className="aspect-square bg-zinc-950 border border-zinc-c50 rounded-xl overflow-hidden cursor-pointer relative group transition-all hover:scale-[1.02] shadow"
              >
                {post.images[0]?.endsWith(".mp4") || post.images[0]?.endsWith(".mov") || post.images[0]?.endsWith(".webm") ? (
                  <video src={post.images[0]} className="w-full h-full object-cover pointer-events-none" />
                ) : (
                  <img src={post.images[0]} alt="Saved grid snap" className="w-full h-full object-cover" />
                )}
                
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center space-x-4 transition-opacity text-white text-xs select-none">
                  <div className="flex items-center space-x-1">
                    <Heart className="w-4.5 h-4.5 text-rose-500 fill-rose-500" />
                    <span className="font-bold font-mono">{post.likes.length}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <MessageCircle className="w-4.5 h-4.5 text-indigo-400 fill-indigo-400" />
                    <span className="font-bold font-mono">{post.comments.length}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* 4. FOCUS SINGLE DETAILED POSTS DIALOG OVERLAYS */}
      {selectedPost && (
        <div className="fixed inset-0 bg-[#040407]/92 z-[60] flex items-center justify-center p-4 backdrop-blur-md animate-[fadeIn_0.15s_ease-out]">
          <div className="absolute inset-0" onClick={() => setSelectedPost(null)}></div>
          
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-zinc-950 rounded-2xl border border-zinc-800 p-2 shadow-2xl">
            {/* Close Key */}
            <button
              onClick={() => setSelectedPost(null)}
              className="absolute top-4 right-4 z-[70] p-1.5 rounded-full bg-black/60 border border-zinc-850 hover:bg-black text-white hover:text-indigo-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <PostCard 
              post={selectedPost} 
              onRefresh={async () => {
                // Refresh single post
                try {
                  const res = await api.posts.getById(selectedPost._id);
                  setSelectedPost(res.post);
                  // Refresh general stats lists
                  fetchProfile();
                  if (onRefreshFeed) onRefreshFeed();
                } catch (e) {
                  console.error(e);
                  setSelectedPost(null);
                }
              }}
              onNavigateToProfile={(username) => {
                setSelectedPost(null);
                if (onNavigateToUser) onNavigateToUser(username);
              }}
            />
          </div>
        </div>
      )}

    </div>
  );
};
