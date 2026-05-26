import React, { useState, useEffect, useRef } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AuthScreen } from "./components/AuthScreen";
import { StoriesBar } from "./components/StoriesBar";
import { StoryViewer } from "./components/StoryViewer";
import { PostCard } from "./components/PostCard";
import { ChatWindow } from "./components/ChatWindow";
import { UserProfileView } from "./components/UserProfileView";
import { SuggestedBar } from "./components/SuggestedBar";
import { PostUploadModal } from "./components/PostUploadModal";
import { SnapchatCamera } from "./components/SnapchatCamera";
import { api } from "./lib/api";
import { Post, StoryGroup, ChatThread, Notification, User } from "./types";
import { 
  Home, 
  Search, 
  PlusSquare, 
  MessageCircle, 
  Bell, 
  User as UserIcon, 
  LogOut, 
  Sparkles, 
  ChevronRight, 
  Search as SearchIcon, 
  Flame, 
  TrendingUp, 
  ArrowLeft,
  X,
  Loader2,
  CheckCircle,
  Clock,
  Send,
  Plus
} from "lucide-react";

// Sub-app containing authentication states
const ArrivoxAppContent: React.FC = () => {
  const { user: currentUser, logout, refreshUser } = useAuth();
  
  // Navigation tabs: 'home' | 'search' | 'post' | 'messages' | 'notifications' | 'profile'
  const [currentTab, setCurrentTab] = useState<string>("home");
  
  // Single User profile detail focal path
  const [focusedProfileId, setFocusedProfileId] = useState<string | null>(null);

  // Common Feed lists
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [feedLoading, setFeedLoading] = useState<boolean>(true);
  
  // Stories state
  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [activeStoryGroupIdx, setActiveStoryGroupIdx] = useState<number | null>(null);
  const [uploadingStory, setUploadingStory] = useState<boolean>(false);
  const [showSnapchatCamera, setShowSnapchatCamera] = useState<boolean>(false);

  // AI Master controls
  const [commentingAll, setCommentingAll] = useState<boolean>(false);
  const [aiResponseMsg, setAiResponseMsg] = useState<string | null>(null);

  const handleAICommentAll = async () => {
    if (commentingAll) return;
    setCommentingAll(true);
    setAiResponseMsg(null);
    try {
      const res = await api.ai.commentAll();
      setAiResponseMsg(res.message);
      await fetchFeed();
      // Auto clear feedback message
      setTimeout(() => {
        setAiResponseMsg(null);
      }, 7000);
    } catch (err: any) {
      alert(err.message || "An error occurred issuing the AI Comment-All scan.");
    } finally {
      setCommentingAll(false);
    }
  };

  // Search tab specific states
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState<boolean>(false);

  // Private Messages tab states
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [chatsLoading, setChatsLoading] = useState<boolean>(true);
  const [activePartner, setActivePartner] = useState<User | null>(null);

  // Alerts Notifications tab states
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifsLoading, setNotifsLoading] = useState<boolean>(true);

  // Suggested triggers
  const [suggestedCount, setSuggestedCount] = useState<number>(0);

  const storyInputRef = useRef<HTMLInputElement>(null);

  // Initial loads
  useEffect(() => {
    if (currentUser) {
      fetchFeed();
      fetchStories();
      fetchUnreadCounts();
    }
  }, [currentUser]);

  // Tab-specific loader triggers
  useEffect(() => {
    if (!currentUser) return;
    
    if (currentTab === "home") {
      fetchFeed();
      fetchStories();
    } else if (currentTab === "messages") {
      fetchChatThreads();
    } else if (currentTab === "notifications") {
      fetchNotifications();
    }
  }, [currentTab]);

  // Network Calls
  const fetchFeed = async () => {
    setFeedLoading(true);
    try {
      const res = await api.posts.getAll();
      setFeedPosts(res.posts);
    } catch (e) {
      console.error("Feed grab failed:", e);
    } finally {
      setFeedLoading(false);
    }
  };

  const fetchStories = async () => {
    try {
      const res = await api.stories.getActive();
      setStoryGroups(res.groups);
    } catch (e) {
      console.error("Stories fetch failed:", e);
    }
  };

  const fetchChatThreads = async () => {
    setChatsLoading(true);
    try {
      const res = await api.messages.getChats();
      setChatThreads(res.chats);
    } catch (e) {
      console.error("Chats fetch failed:", e);
    } finally {
      setChatsLoading(false);
    }
  };

  const fetchNotifications = async () => {
    setNotifsLoading(true);
    try {
      const res = await api.notifications.getAll();
      setNotifications(res.notifications);
    } catch (e) {
      console.error("Notifications fetch failed:", e);
    } finally {
      setNotifsLoading(false);
    }
  };

  const fetchUnreadCounts = async () => {
    try {
      const resNotif = await api.notifications.getAll();
      setNotifications(resNotif.notifications);
    } catch (e) {
      console.error("Unread counts sync error:", e);
    }
  };

  // Trigger file-based story upload
  const handleStoryFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && currentUser) {
      setUploadingStory(true);
      const file = e.target.files[0];
      try {
        const fd = new FormData();
        fd.append("media", file);
        await api.stories.create(fd);
        
        // Refresh stories
        await fetchStories();
        alert("✨ Story published safely for 24 hours on ARRIVOX!");
      } catch (err) {
        console.error("Failed to share story:", err);
        alert("Media upload failed. Please verify formats.");
      } finally {
        setUploadingStory(false);
        if (storyInputRef.current) storyInputRef.current.value = "";
      }
    }
  };

  // Perform real-time username searching
  const handleSearchKeyPress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    try {
      const res = await api.auth.searchUsers(searchQuery);
      setSearchResults(res.users);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  // Clear unreads
  const handleMarkNotificationsAllSeen = async () => {
    try {
      await api.notifications.markSeen();
      setNotifications((prev) => prev.map(n => ({ ...n, seen: true })));
    } catch (e) {
      console.error(e);
    }
  };

  // Unified link navigation interceptor
  const handleNavigateToUser = (username: string) => {
    setFocusedProfileId(username);
  };

  const handleStartChat = (partner: User) => {
    setFocusedProfileId(null);
    setActivePartner(partner);
    setCurrentTab("messages");
  };

  if (!currentUser) {
    return <AuthScreen />;
  }

  // Count unread message threads and alerts
  const unreadAlertsCount = notifications.filter(n => !n.seen).length;

  return (
    <div className="min-h-screen bg-[#07070a] text-zinc-100 flex flex-col items-center">
      
      {/* Hidden uploader widget for Stories */}
      <input 
        type="file" 
        ref={storyInputRef} 
        onChange={handleStoryFileSelected} 
        accept="image/*,video/*" 
        className="hidden" 
      />

      {/* 1. MASTER RESPONSIVE GRID BOX (Limits stretching on ultra wide screens) */}
      <div className="w-full max-w-5xl flex flex-col min-h-screen relative pb-20 sm:pb-0">
        
        {/* TOP COMPONENT HEADER BRAND BAR */}
        <header className="sticky top-0 z-40 bg-[#07070a]/80 backdrop-blur-md border-b border-zinc-900 px-4 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3 select-none">
            {focusedProfileId && (
              <button 
                onClick={() => setFocusedProfileId(null)}
                className="p-1.5 rounded-full hover:bg-zinc-850 text-zinc-400 hover:text-indigo-400 transition-all cursor-pointer mr-1"
                title="Go back"
              >
                <ArrowLeft className="w-5 h-5 animate-[slideLeft_0.2s_ease-out]" />
              </button>
            )}
            <h1 
              onClick={() => { setFocusedProfileId(null); setCurrentTab("home"); }}
              className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-fuchsia-400 drop-shadow-[0_2px_4px_rgba(168,85,247,0.15)] cursor-pointer"
            >
              ARRIVOX
            </h1>
            <span className="hidden sm:inline-block text-[9.5px] px-2 py-0.5 border border-indigo-500/20 bg-indigo-500/5 text-indigo-400 rounded-full font-mono tracking-widest font-bold uppercase transition-all shadow-[0_0_8px_rgba(99,102,241,0.05)]">
              PRO 3D V1
            </span>
          </div>

          <div className="flex items-center space-x-3.5 select-none">
            {/* Quick alert notifications metrics */}
            {unreadAlertsCount > 0 && (
              <button 
                onClick={() => { setFocusedProfileId(null); setCurrentTab("notifications"); }}
                className="px-2.5 py-1 text-[10px] rounded-full border border-rose-500/20 bg-rose-500/10 text-rose-400 font-bold tracking-tight flex items-center space-x-1 animate-pulse"
              >
                <span>●</span>
                <span>{unreadAlertsCount} alerts</span>
              </button>
            )}

            {/* User Head Icon Banner */}
            <div 
              onClick={() => { setFocusedProfileId(null); setCurrentTab("profile"); }}
              className="w-8 h-8 rounded-full p-0.5 bg-gradient-to-tr from-indigo-505 via-purple-600 to-amber-500 cursor-pointer shadow-sm hover:scale-105 transition-transform"
              title="View my parameters"
            >
              <img 
                src={currentUser?.profilePic} 
                alt="Me header banner" 
                className="w-full h-full object-cover rounded-full border border-black" 
              />
            </div>
          </div>
        </header>

        {/* 2. MAIN ACTIVE LAYOUT VIEWPORT CONTAINER */}
        <main className="flex-1 p-4 overflow-hidden">
          
          {focusedProfileId ? (
            /* Intercept and render Profile view in focal stage if requested by post clicks */
            <UserProfileView 
              idOrUsername={focusedProfileId} 
              onBackToFeed={() => setFocusedProfileId(null)}
              onNavigateToUser={handleNavigateToUser}
              onRefreshFeed={() => {
                fetchFeed();
                setSuggestedCount(prev => prev + 1);
              }}
              onStartChat={handleStartChat}
            />
          ) : (
            /* Render standard tab sheets */
            <>
              
              {/* === === TAB 1: HOME FEED VIEW === === */}
              {currentTab === "home" && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Left feeds column */}
                  <div className="md:col-span-2 space-y-6">
                    {/* Story circles bar */}
                    <StoriesBar 
                      groups={storyGroups} 
                      onOpenStory={(idx) => setActiveStoryGroupIdx(idx)}
                      onUploadStoryTrigger={() => storyInputRef.current?.click()}
                      onCameraTrigger={() => setShowSnapchatCamera(true)}
                    />
                    
                    {uploadingStory && (
                      <div className="p-3 bg-zinc-900 border border-zinc-c00 rounded-xl flex items-center justify-center space-x-2 text-xs text-zinc-400 animate-pulse">
                        <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                        <span className="font-mono">Uploading media frame to stories...</span>
                      </div>
                    )}

                    {/* ARRIVOX AI Companion Hub */}
                    <div className="bg-gradient-to-r from-indigo-950/20 via-[#13121d] to-purple-950/20 border-2 border-indigo-500/20 rounded-2xl p-4.5 shadow-[0_6px_25px_rgba(99,102,241,0.06)] relative overflow-hidden flex flex-col space-y-3.5 mb-2">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl"></div>
                      
                      {aiResponseMsg && (
                        <div className="px-3.5 py-2.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 rounded-xl text-[10px] font-mono leading-relaxed flex items-center space-x-2 animate-[scaleUp_0.15s_ease-out]">
                          <span className="text-sm shrink-0">✨</span>
                          <span>{aiResponseMsg}</span>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center space-x-3.5">
                          <div className="w-10 h-10 rounded-full bg-indigo-600/10 border border-indigo-400/40 flex items-center justify-center animate-pulse text-indigo-400 shrink-0 shadow-[0_0_12px_rgba(99,102,241,0.2)]">
                            <Sparkles className="w-4.5 h-4.5 text-indigo-400 font-bold" />
                          </div>
                          <div>
                            <h4 className="text-xs font-black text-white font-mono tracking-wide uppercase flex items-center space-x-1">
                              <span>ARRIVOX AI Companion</span>
                              <span className="text-[8px] bg-indigo-500/15 text-indigo-300 border border-indigo-500/20 px-1.5 py-0.5 rounded-full uppercase tracking-wider scale-95 font-semibold">Ready</span>
                            </h4>
                            <p className="text-[10px] text-zinc-400 font-sans leading-normal mt-0.5 max-w-sm">
                              Instantly write unique Gemini-powered comments for every untouched post on your current feed!
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleAICommentAll}
                          disabled={commentingAll || feedPosts.length === 0}
                          className="w-full sm:w-auto px-4.5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 border-b-2 border-indigo-700 hover:brightness-110 active:border-b-0 active:translate-y-0.5 text-white text-[10px] uppercase font-extrabold tracking-wider font-mono flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-[0_4px_12px_rgba(99,102,241,0.2)] disabled:opacity-55 disabled:pointer-events-none"
                        >
                          {commentingAll ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                              <span>Commenting feed...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5 text-white" />
                              <span>🤖 AI Comment All</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Feed lists */}
                    <div className="space-y-6">
                      {feedLoading ? (
                        <div className="flex items-center justify-center p-24">
                          <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
                        </div>
                      ) : feedPosts.length === 0 ? (
                        <div className="p-12 text-center bg-[#111116] rounded-2xl border-2 border-zinc-800/60 shadow-lg text-zinc-550 space-y-4">
                          <div className="w-12 h-12 rounded-full border border-zinc-800 flex items-center justify-center mx-auto text-xl">🎴</div>
                          <h3 className="text-zinc-300 font-extrabold text-sm uppercase tracking-wider">Feed Is Empty</h3>
                          <p className="text-zinc-500 text-xs max-w-sm mx-auto font-sans leading-relaxed">
                            Be the first to create local posts or stories! Tap the navigation post tab below to share carousels.
                          </p>
                        </div>
                      ) : (
                        feedPosts.map((post) => (
                          <PostCard 
                            key={post._id} 
                            post={post} 
                            onRefresh={() => {
                              fetchFeed();
                              fetchStories();
                            }}
                            onNavigateToProfile={handleNavigateToUser}
                          />
                        ))
                      )}
                    </div>
                  </div>

                  {/* Right sidebars suggested column (Visible medium+) */}
                  <div className="hidden md:block space-y-6 select-none">
                    
                    {/* Tiny User Snapshot Card */}
                    <div className="bg-[#12121a]/85 border border-zinc-850 p-4 rounded-2xl flex items-center justify-between">
                      <div className="flex items-center space-x-3.5">
                        <img 
                          src={currentUser?.profilePic} 
                          alt="Thumbnail my profile" 
                          className="w-9 h-9 object-cover rounded-full border border-zinc-800" 
                        />
                        <div>
                          <div className="text-xs font-black text-white font-mono">@{currentUser?.username}</div>
                          <div className="text-[10px] text-zinc-500 truncate max-w-[120px] font-sans">{currentUser?.fullName}</div>
                        </div>
                      </div>
                      <button 
                        onClick={logout}
                        className="p-1.5 hover:bg-rose-500/10 text-zinc-500 hover:text-rose-450 rounded-full transition-all cursor-pointer"
                        title="Logout profile"
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Suggested profiles lists */}
                    <SuggestedBar 
                      onNavigateToUser={handleNavigateToUser} 
                      refreshTrigger={suggestedCount}
                    />

                    {/* Desktop credit tags */}
                    <div className="px-3 text-[10px] text-zinc-600 leading-normal.5 select-none space-y-1 font-mono">
                      <p>© 2026 ARRIVOX NETWORK CO.</p>
                      <p>Secure peer communication channels. Media frames persist server-side, expiring appropriately.</p>
                    </div>

                  </div>

                </div>
              )}

              {/* === === TAB 2: INSTANT SEARCH VIEW === === */}
              {currentTab === "search" && (
                <div className="max-w-2xl mx-auto space-y-6">
                  
                  {/* Search query field Form */}
                  <form onSubmit={handleSearchKeyPress} className="flex gap-2">
                    <div className="relative flex-1">
                      <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-zinc-500" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search users by typing name or handle..."
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-900 border border-zinc-820 font-mono text-zinc-200 text-xs placeholder-zinc-500 focus:outline-none focus:border-indigo-500/80 transition-all focus:ring-4 focus:ring-indigo-600/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 border-b-2 border-indigo-700 active:border-b-0 active:translate-y-0.5 text-white text-xs font-extrabold cursor-pointer hover:brightness-110 shadow"
                    >
                      Search
                    </button>
                  </form>

                  {/* Search Results listing */}
                  <div className="space-y-4">
                    {searching ? (
                      <div className="flex items-center justify-center p-12">
                        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                      </div>
                    ) : searchResults.length === 0 ? (
                      searchQuery.trim() !== "" ? (
                        <p className="text-center text-xs text-zinc-500 italic font-mono py-12">No search matches found for "{searchQuery}".</p>
                      ) : (
                        /* Default exploration listings suggest */
                        <div className="bg-[#12121a]/90 border border-zinc-850 rounded-2xl p-5 space-y-4 shadow">
                          <div className="flex items-center space-x-2 border-b border-zinc-805 pb-2 uppercase tracking-wider font-mono text-xs">
                            <TrendingUp className="w-4 h-4 text-purple-400" />
                            <span className="text-zinc-200 font-extrabold">Active Arrivox Members</span>
                          </div>
                          
                          <SuggestedBar 
                            onNavigateToUser={handleNavigateToUser} 
                            refreshTrigger={suggestedCount}
                          />
                        </div>
                      )
                    ) : (
                      <div className="bg-[#12121a]/95 border border-zinc-820 rounded-2xl p-4 divide-y divide-zinc-800/40 shadow">
                        {searchResults.map((u) => (
                          <div 
                            key={u._id}
                            onClick={() => handleNavigateToUser(u.username)}
                            className="flex items-center justify-between py-3 cursor-pointer group hover:bg-zinc-900/10 transition-colors px-1"
                          >
                            <div className="flex items-center space-x-3.5">
                              <img src={u.profilePic} alt={u.username} className="w-10 h-10 object-cover rounded-full border border-zinc-800" />
                              <div>
                                <h4 className="text-xs font-black text-white font-mono group-hover:text-indigo-400 transition-colors">@{u.username}</h4>
                                <p className="text-[10px] text-zinc-500 font-sans">{u.fullName}</p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-zinc-650 group-hover:text-indigo-400 transition-colors" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* === === TAB 3: POST UPLOADER VIEW === === */}
              {currentTab === "post" && (
                <div className="max-w-md mx-auto">
                  <PostUploadModal 
                    onSuccess={() => {
                      fetchFeed();
                      setCurrentTab("home");
                      alert("🚀 Post published instantly on the feed!");
                    }}
                    onCameraRequest={() => setShowSnapchatCamera(true)}
                  />
                </div>
              )}

              {/* === === TAB 4: PRIVATE MESSENGER VIEW === === */}
              {currentTab === "messages" && (
                <div className="max-w-4xl mx-auto">
                  {activePartner ? (
                    <ChatWindow 
                      partner={activePartner} 
                      onBack={() => {
                        setActivePartner(null);
                        fetchChatThreads(); // refresh threads when exiting chat
                      }}
                    />
                  ) : (
                    /* Thread List Inbox */
                    <div className="bg-[#12121a]/90 border-2 border-zinc-c00/80 rounded-2xl p-5 shadow-2xl space-y-4">
                      
                      <div className="border-b border-zinc-805 pb-3 flex items-center justify-between">
                        <div className="flex items-center space-x-2 font-mono uppercase tracking-wider text-xs font-extrabold text-zinc-200">
                          <MessageCircle className="w-4 h-4 text-indigo-400" />
                          <span>P2P Communicator</span>
                        </div>
                        <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 rounded-full font-mono uppercase tracking-widest font-bold">
                          {chatThreads.length} active logs
                        </span>
                      </div>

                      <div className="divide-y divide-zinc-800/40 overflow-y-auto max-h-[64vh]">
                        {chatsLoading ? (
                          <div className="flex items-center justify-center py-20">
                            <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                          </div>
                        ) : chatThreads.length === 0 ? (
                          <div className="py-20 text-center space-y-3">
                            <p className="text-xs text-zinc-500 italic font-mono">No active messenger relationships yet.</p>
                            <button
                              onClick={() => {
                                // Transition to search so user can locate accounts
                                setCurrentTab("search");
                              }}
                              className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-xl text-xs font-bold shadow active:translate-y-0.5 cursor-pointer"
                            >
                              Search users to chat
                            </button>
                          </div>
                        ) : (
                          chatThreads.map((thread) => (
                            <div
                              key={thread.partner._id}
                              onClick={() => setActivePartner(thread.partner)}
                              className="flex items-center justify-between py-3.5 group cursor-pointer hover:bg-zinc-900/10 transition-colors px-1"
                            >
                              <div className="flex items-center space-x-3.5">
                                {/* Avatar wrap */}
                                <div className="relative">
                                  <img 
                                    src={thread.partner.profilePic} 
                                    alt={thread.partner.username} 
                                    className="w-11 h-11 object-cover rounded-full border border-zinc-800" 
                                  />
                                  <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#12121a] ${thread.isOnline ? "bg-emerald-500" : "bg-zinc-650"}`}></span>
                                </div>
                                <div className="space-y-0.5 max-w-[180px] sm:max-w-xs">
                                  <h4 className="text-xs font-extrabold text-white font-mono tracking-tight group-hover:text-indigo-400 transition-colors">
                                    @{thread.partner.username}
                                  </h4>
                                  <p className={`text-[11px] truncate font-sans ${thread.unreadCount > 0 ? "font-black text-indigo-400" : "text-zinc-500"}`}>
                                    {thread.lastMessage.text || "sent an attachment"}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right flex flex-col items-end space-y-1 select-none">
                                <span className="text-[9px] text-zinc-650 font-mono">
                                  {new Date(thread.lastMessage.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                </span>
                                {thread.unreadCount > 0 && (
                                  <span className="w-5 h-5 rounded-full bg-indigo-500 border border-indigo-600 hover:brightness-110 text-white text-[9px] font-black font-mono flex items-center justify-center shadow">
                                    {thread.unreadCount}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                    </div>
                  )}
                </div>
              )}

              {/* === === TAB 5: ALERTS NOTIFICATIONS VIEW === === */}
              {currentTab === "notifications" && (
                <div className="max-w-2xl mx-auto bg-[#12121a]/90 border-2 border-zinc-c00/80 rounded-2xl p-5 shadow-2xl space-y-4">
                  
                  {/* Alert header row with seen hook buttons */}
                  <div className="border-b border-zinc-805 pb-3 flex items-center justify-between font-mono uppercase tracking-wider text-xs">
                    <div className="flex items-center space-x-2 font-extrabold text-zinc-200">
                      <Bell className="w-4 h-4 text-purple-400 animate-bounce" />
                      <span>Notification Desk</span>
                    </div>
                    {notifications.some(n => !n.seen) && (
                      <button
                        onClick={handleMarkNotificationsAllSeen}
                        className="px-3 py-1 bg-purple-500/15 border border-purple-500/25 text-purple-400 rounded-lg text-[9px] font-bold hover:bg-purple-500 hover:text-white transition-all cursor-pointer"
                      >
                        Dismiss All
                      </button>
                    )}
                  </div>

                  {/* Notification items */}
                  <div className="divide-y divide-zinc-800/40 overflow-y-auto max-h-[64vh]">
                    {notifsLoading ? (
                      <div className="flex items-center justify-center py-20">
                        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="py-20 text-center text-xs text-zinc-500 italic font-mono">
                        No social alerts registered on ARRIVOX yet.
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <div 
                          key={notif._id}
                          className={`flex items-center justify-between py-3 px-1 transition-all rounded-lg ${!notif.seen ? "bg-indigo-500/5 border-l-2 border-indigo-500 pl-2" : ""}`}
                        >
                          <div className="flex items-center space-x-3.5">
                            <img 
                              src={notif.senderProfilePic} 
                              alt={notif.senderUsername} 
                              onClick={() => handleNavigateToUser(notif.senderUsername)}
                              className="w-10 h-10 object-cover rounded-full border border-zinc-800 cursor-pointer" 
                            />
                            <div>
                              <p className="text-xs text-zinc-300 font-sans">
                                <strong 
                                  onClick={() => handleNavigateToUser(notif.senderUsername)}
                                  className="text-white hover:text-indigo-400 transition-colors cursor-pointer mr-1 font-mono hover:underline"
                                >
                                  @{notif.senderUsername}
                                </strong>
                                {notif.text}
                              </p>
                              <span className="text-[9px] text-zinc-600 font-mono mt-0.5 flex items-center space-x-1.5">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{new Date(notif.createdAt).toLocaleDateString()} at {new Date(notif.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                              </span>
                            </div>
                          </div>

                          {/* Quick trigger indicator detail post links */}
                          {notif.postId && (
                            <button
                              onClick={() => setFocusedProfileId(notif.postId!)}
                              className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-indigo-500 text-indigo-400 transition-all cursor-pointer text-[10px] font-mono hover:scale-102"
                            >
                              Explore
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                </div>
              )}

              {/* === === TAB 6: PROFILE PORTFOLIO VIEW === === */}
              {currentTab === "profile" && (
                <UserProfileView 
                  idOrUsername={currentUser.username} 
                  onRefreshFeed={() => {
                    fetchFeed();
                    setSuggestedCount(prev => prev + 1);
                  }}
                  onNavigateToUser={handleNavigateToUser}
                  onStartChat={handleStartChat}
                />
              )}

            </>
          )}

        </main>

        {/* 3. BOTTOM GLASS NAVIGATION NAVBAR */}
        <nav className="fixed bottom-0 left-0 right-0 sm:sticky sm:bottom-4 sm:top-auto sm:my-4 z-40 bg-[#121219]/90 backdrop-blur-md border-t sm:border border-zinc-800 sm:rounded-2xl px-4 py-3 shadow-[0_-10px_35px_rgba(0,0,0,0.8)] sm:shadow-[0_15px_30px_rgba(0,0,0,0.8)] flex items-center justify-around sm:mx-4 animate-[slideUp_0.3s_ease-out] select-none">
          {/* Home Tab */}
          <button
            onClick={() => { setFocusedProfileId(null); setCurrentTab("home"); }}
            className={`flex flex-col items-center justify-center space-y-1 cursor-pointer transition-colors relative group`}
            title="Arrivox Home Feed"
          >
            <Home className={`w-5.5 h-5.5 transition-transform group-hover:scale-110 active:scale-95 ${currentTab === "home" && !focusedProfileId ? "text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]" : "text-zinc-550 hover:text-zinc-350"}`} />
            <span className={`text-[9px] font-mono tracking-wide ${currentTab === "home" && !focusedProfileId ? "text-white font-black" : "text-zinc-600"}`}>Feed</span>
          </button>

          {/* Search Tab */}
          <button
            onClick={() => { setFocusedProfileId(null); setCurrentTab("search"); }}
            className={`flex flex-col items-center justify-center space-y-1 cursor-pointer transition-colors relative group`}
            title="Search database"
          >
            <Search className={`w-5.5 h-5.5 transition-transform group-hover:scale-110 active:scale-95 ${currentTab === "search" && !focusedProfileId ? "text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]" : "text-zinc-550 hover:text-zinc-350"}`} />
            <span className={`text-[9px] font-mono tracking-wide ${currentTab === "search" && !focusedProfileId ? "text-white font-black" : "text-zinc-600"}`}>Find</span>
          </button>

          {/* Post upload Tab */}
          <button
            onClick={() => { setFocusedProfileId(null); setCurrentTab("post"); }}
            className={`flex flex-col items-center justify-center space-y-1 cursor-pointer transition-colors relative group`}
            title="Deploy multi post carousels"
          >
            <PlusSquare className={`w-5.5 h-5.5 transition-transform group-hover:scale-110 active:scale-95 ${currentTab === "post" && !focusedProfileId ? "text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]" : "text-zinc-550 hover:text-zinc-350"}`} />
            <span className={`text-[9px] font-mono tracking-wide ${currentTab === "post" && !focusedProfileId ? "text-white font-black" : "text-zinc-600"}`}>Deploy</span>
          </button>

          {/* Messages private Tab */}
          <button
            onClick={() => { setFocusedProfileId(null); setCurrentTab("messages"); }}
            className={`flex flex-col items-center justify-center space-y-1 cursor-pointer transition-colors relative group`}
            title="Secure messenger inbox"
          >
            <MessageCircle className={`w-5.5 h-5.5 transition-transform group-hover:scale-110 active:scale-95 ${currentTab === "messages" && !focusedProfileId ? "text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]" : "text-zinc-550 hover:text-zinc-350"}`} />
            <span className={`text-[9px] font-mono tracking-wide ${currentTab === "messages" && !focusedProfileId ? "text-white font-black" : "text-zinc-600"}`}>Chats</span>
          </button>

          {/* Alerts Notifications Tab */}
          <button
            onClick={() => { setFocusedProfileId(null); setCurrentTab("notifications"); }}
            className={`flex flex-col items-center justify-center space-y-1 cursor-pointer transition-colors relative group`}
            title="Notification desk Alerts"
          >
            <Bell className={`w-5.5 h-5.5 transition-transform group-hover:scale-110 active:scale-95 ${currentTab === "notifications" && !focusedProfileId ? "text-fuchsia-400 drop-shadow-[0_0_8px_rgba(232,121,249,0.5)]" : "text-zinc-550 hover:text-zinc-350"}`} />
            <span className={`text-[9px] font-mono tracking-wide ${currentTab === "notifications" && !focusedProfileId ? "text-white font-black" : "text-zinc-600"}`}>Alerts</span>
          </button>

          {/* Profile Tab */}
          <button
            onClick={() => { setFocusedProfileId(null); setCurrentTab("profile"); }}
            className={`flex flex-col items-center justify-center space-y-1 cursor-pointer transition-colors relative group`}
            title="View parameters"
          >
            <UserIcon className={`w-5.5 h-5.5 transition-transform group-hover:scale-110 active:scale-95 ${currentTab === "profile" && !focusedProfileId ? "text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]" : "text-zinc-550 hover:text-zinc-350"}`} />
            <span className={`text-[9px] font-mono tracking-wide ${currentTab === "profile" && !focusedProfileId ? "text-white font-black" : "text-zinc-600"}`}>Me</span>
          </button>
        </nav>

        {/* 4. DIALOG IMMERSIVE STORY VIEWER MODAL */}
        {activeStoryGroupIdx !== null && (
          <StoryViewer 
            groups={storyGroups} 
            initialGroupIndex={activeStoryGroupIdx} 
            onClose={() => setActiveStoryGroupIdx(null)}
            onRefresh={fetchStories}
          />
        )}

        {/* 5. SNAPCHAT-TYPE INTERACTIVE CAMERA PORTAL */}
        {showSnapchatCamera && (
          <SnapchatCamera
            onClose={() => setShowSnapchatCamera(false)}
            onPostCreated={() => {
              fetchFeed();
              setShowSnapchatCamera(false);
            }}
            onStoryShared={() => {
              fetchStories();
              setShowSnapchatCamera(false);
            }}
          />
        )}

      </div>
    </div>
  );
};

// Main Export Component utilizing context
export default function App() {
  return (
    <AuthProvider>
      <ArrivoxAppContent />
    </AuthProvider>
  );
}
