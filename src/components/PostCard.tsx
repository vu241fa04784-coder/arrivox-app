import React, { useState } from "react";
import { Post, Comment, User } from "../types";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { 
  Heart, 
  MessageCircle, 
  Bookmark, 
  Share2, 
  Trash2, 
  Edit3, 
  ChevronLeft, 
  ChevronRight, 
  Send, 
  CornerDownRight, 
  MoreVertical,
  Clock,
  Sparkles,
  Loader2
} from "lucide-react";

interface PostCardProps {
  post: Post;
  onRefresh: () => void;
  onNavigateToProfile: (username: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({ 
  post, 
  onRefresh, 
  onNavigateToProfile 
}) => {
  const { user: currentUser } = useAuth();
  
  // Carousel index
  const [activeMediaIdx, setActiveMediaIdx] = useState<number>(0);
  
  // Double tap like animation
  const [showHeartPop, setShowHeartPop] = useState<boolean>(false);
  const [lastTap, setLastTap] = useState<number>(0);

  // States
  const [showComments, setShowComments] = useState<boolean>(false);
  const [commentText, setCommentText] = useState<string>("");
  const [replyText, setReplyText] = useState<string>("");
  const [activeReplyCommentId, setActiveReplyCommentId] = useState<string | null>(null);

  // Editing state
  const [isEditingCaption, setIsEditingCaption] = useState<boolean>(false);
  const [editedCaption, setEditedCaption] = useState<string>(post.caption);

  // Custom Delete Modal State
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [deletingPost, setDeletingPost] = useState<boolean>(false);

  // AI states
  const [generatingAIComment, setGeneratingAIComment] = useState<boolean>(false);

  const handleAIComment = async () => {
    if (generatingAIComment) return;
    setGeneratingAIComment(true);
    try {
      await api.ai.generateComment(post._id);
      setShowComments(true);
      onRefresh();
    } catch (err: any) {
      alert(err.message || "Failed to generate AI comment.");
    } finally {
      setGeneratingAIComment(false);
    }
  };

  // General share state
  const [showShareAlert, setShowShareAlert] = useState<boolean>(false);

  const isLiked = currentUser ? post.likes.includes(currentUser._id) : false;
  const isSaved = currentUser ? currentUser.savedPosts.includes(post._id) : false;
  const isMyPost = currentUser ? post.userId === currentUser._id : false;

  const handleMediaDoubleTap = async () => {
    const now = Date.now();
    const DOUBLE_PRESS_DELAY = 300;
    
    if (now - lastTap < DOUBLE_PRESS_DELAY) {
      // It is a double tap!
      if (!isLiked) {
        await handleLike();
      }
      setShowHeartPop(true);
      setTimeout(() => setShowHeartPop(false), 800);
    }
    setLastTap(now);
  };

  const handleLike = async () => {
    try {
      await api.posts.like(post._id);
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async () => {
    try {
      await api.posts.save(post._id);
      // Wait for auth session refresh to update logged-in user saved files lists
      const res = await api.auth.getMe();
      if (currentUser) {
        currentUser.savedPosts = res.user.savedPosts;
      }
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async () => {
    setDeletingPost(true);
    try {
      await api.posts.delete(post._id);
      setShowDeleteModal(false);
      onRefresh();
    } catch (e: any) {
      console.error(e);
      alert(e.message || "Failed to delete post.");
    } finally {
      setDeletingPost(false);
    }
  };

  const handleSaveCaption = async () => {
    try {
      await api.posts.updateCaption(post._id, editedCaption);
      setIsEditingCaption(false);
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      await api.posts.addComment(post._id, commentText.trim());
      setCommentText("");
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddReply = async (e: React.FormEvent, commentId: string) => {
    e.preventDefault();
    if (!replyText.trim()) return;

    try {
      await api.posts.addReply(post._id, commentId, replyText.trim());
      setReplyText("");
      setActiveReplyCommentId(null);
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleShare = () => {
    const shareLink = `${window.location.origin}/posts/${post._id}`;
    navigator.clipboard.writeText(shareLink).then(() => {
      setShowShareAlert(true);
      setTimeout(() => setShowShareAlert(false), 2000);
    });
  };

  const handleFollowUser = async () => {
    try {
      await api.auth.followUser(post.userId);
      onRefresh();
    } catch (e) {
      console.error(e);
    }
  };

  const isFollowingUser = currentUser?.following.includes(post.userId);

  return (
    <div className="bg-[#12121a]/95 border-2 border-zinc-800/80 rounded-2xl overflow-hidden shadow-[0_15px_35px_rgba(0,0,0,0.6)] relative group flex flex-col mb-6 animate-[fadeIn_0.3s_ease-out]">
      
      {/* Absolute custom glassmorphism delete confirmation screen */}
      {showDeleteModal && (
        <div className="absolute inset-0 bg-[#07070c]/95 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center animate-[fadeIn_0.15s_ease-out] select-none">
          <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mb-4 text-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.15)]">
            <Trash2 className="w-6.5 h-6.5 animate-bounce" />
          </div>
          <h3 className="text-white text-base font-black font-mono tracking-wide uppercase mb-1.5">Purge this share?</h3>
          <p className="text-zinc-400 text-xs font-sans max-w-xs leading-relaxed mb-6">
            This post, companion AI comments, and media assets will be permanently wiped from the ARRIVOX feed.
          </p>
          <div className="flex items-center space-x-3 w-full max-w-[240px]">
            <button
              type="button"
              onClick={() => setShowDeleteModal(false)}
              disabled={deletingPost}
              className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold font-mono tracking-wide px-3 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deletingPost}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 border-b-2 border-rose-700 text-white text-xs font-black font-mono tracking-wide uppercase flex items-center justify-center space-x-1.5 hover:brightness-110 px-3 hover:-translate-y-0.5 active:translate-y-0 active:border-b-0 transition-all cursor-pointer disabled:opacity-40 shadow-[0_4px_12px_rgba(239,68,68,0.2)]"
            >
              {deletingPost ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Deleting</span>
                </>
              ) : (
                <span>Delete</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 1. CARD TOP USER METADATA HEADER */}
      <div className="flex items-center justify-between p-4 border-b border-zinc-800/40 bg-[#14141d]/50">
        <div className="flex items-center space-x-3.5">
          <div 
            onClick={() => onNavigateToProfile(post.username)}
            className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500 cursor-pointer hover:scale-105 transition-transform"
          >
            <img 
              src={post.profilePic} 
              alt={post.username} 
              className="w-full h-full object-cover rounded-full border border-[#111116]" 
            />
          </div>
          <div>
            <div className="text-sm font-extrabold text-white hover:text-indigo-400 cursor-pointer font-mono flex items-center space-x-1.5" onClick={() => onNavigateToProfile(post.username)}>
              <span>@{post.username}</span>
              {isMyPost && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-400 uppercase font-mono tracking-widest font-normal">Author</span>}
            </div>
            <div className="text-[10px] text-zinc-500 font-mono flex items-center space-x-1 mt-0.5">
              <Clock className="w-3 h-3 text-zinc-600" />
              <span>{new Date(post.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Action Header Keys (Follow / Delete / Edit) */}
        <div className="flex items-center space-x-2.5">
          {!isMyPost && currentUser && (
            <button
              onClick={handleFollowUser}
              className={`text-xs px-3 py-1 rounded-full font-bold cursor-pointer transition-all border shadow-[0_2px_4px_rgba(0,0,0,0.2)] ${
                isFollowingUser
                  ? "bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700"
                  : "bg-gradient-to-r from-indigo-500 to-indigo-600 hover:brightness-110 border-indigo-500 text-white shadow-[0_3px_8px_rgba(99,102,241,0.25)] border-b-2 active:border-b-0 active:translate-y-0.5"
              }`}
            >
              {isFollowingUser ? "Following" : "Follow Back"}
            </button>
          )}

          {isMyPost && (
            <div className="flex items-center space-x-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => {
                  setIsEditingCaption(!isEditingCaption);
                  setEditedCaption(post.caption);
                }}
                className="p-1.5 text-zinc-500 hover:text-indigo-400 hover:bg-zinc-800/40 rounded-full transition-colors cursor-pointer"
                title="Edit caption"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="p-1.5 text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 rounded-full transition-all cursor-pointer"
                title="Purge post"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. MEDIA PORTRAITS & DOUBLE TAP CAPABILITIES */}
      <div 
        className="relative aspect-square w-full bg-zinc-950 flex items-center justify-center overflow-hidden cursor-pointer select-none"
        onClick={handleMediaDoubleTap}
      >
        {/* Double-tap love popup animation */}
        {showHeartPop && (
          <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/10 select-none pointer-events-none animate-[ping_0.5s_ease-out]">
            <Heart className="w-24 h-24 text-rose-500 fill-rose-500 drop-shadow-[0_0_20px_rgba(244,63,94,0.8)] filter" />
          </div>
        )}

        {/* Active Media Asset */}
        <div className="w-full h-full">
          {post.images[activeMediaIdx]?.endsWith(".mp4") || post.images[activeMediaIdx]?.endsWith(".mov") || post.images[activeMediaIdx]?.endsWith(".webm") ? (
            <video 
              src={post.images[activeMediaIdx]} 
              controls
              className="w-full h-full object-cover"
            />
          ) : (
            <img 
              src={post.images[activeMediaIdx]} 
              alt={`Asset carousel ${activeMediaIdx}`} 
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover" 
            />
          )}
        </div>

        {/* Carousel Slider Controls */}
        {post.images.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMediaIdx((prev) => (prev > 0 ? prev - 1 : post.images.length - 1));
              }}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 border border-zinc-800 text-white flex items-center justify-center hover:bg-black/85 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveMediaIdx((prev) => (prev < post.images.length - 1 ? prev + 1 : 0));
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 border border-zinc-800 text-white flex items-center justify-center hover:bg-black/85 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            
            {/* Inline dot markers indicators */}
            <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex space-x-1.5 p-1 rounded-full bg-black/40 backdrop-blur-md">
              {post.images.map((_, i) => (
                <div 
                  key={i} 
                  className={`w-1.5 h-1.5 rounded-full transition-all ${activeMediaIdx === i ? "bg-indigo-500 w-3" : "bg-white/40"}`}
                ></div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* 3. BUTTONS PANEL AND COUNTERS (3D Tactile Design) */}
      <div className="p-4 flex flex-col space-y-3 bg-[#111118]/80 border-b border-zinc-800/40">
        
        {/* Buttons tray */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3.5">
            {/* Like */}
            <button
              onClick={handleLike}
              className={`p-2.5 rounded-full border border-zinc-800 bg-[#161622]/60 hover:bg-[#1f1f31] transition-all cursor-pointer relative shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)] active:scale-95`}
              title="Like Post"
            >
              <Heart className={`w-5 h-5 transition-transform active:scale-125 ${isLiked ? "text-rose-500 fill-rose-500 drop-shadow-[0_0_10px_rgba(244,63,94,0.5)]" : "text-zinc-400"}`} />
            </button>

            {/* Comment toggler */}
            <button
              onClick={() => setShowComments(!showComments)}
              className="p-2.5 rounded-full border border-zinc-800 bg-[#161622]/60 hover:bg-[#1f1f31] transition-all cursor-pointer relative shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)] active:scale-95"
              title="Speak comments"
            >
              <MessageCircle className={`w-5 h-5 ${showComments ? "text-purple-400" : "text-zinc-400"}`} />
            </button>

            {/* Share link cloner */}
            <button
              onClick={handleShare}
              className="p-2.5 rounded-full border border-zinc-800 bg-[#161622]/60 hover:bg-[#1f1f31] transition-all cursor-pointer relative shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)] active:scale-95"
              title="Export post link"
            >
              <Share2 className="w-5 h-5 text-zinc-400 hover:text-indigo-400" />
            </button>

            {/* AI Companion Auto comment trigger */}
            <button
              onClick={handleAIComment}
              disabled={generatingAIComment}
              className={`p-2.5 rounded-full border border-indigo-500/25 bg-indigo-950/40 hover:bg-indigo-900/40 hover:border-indigo-500/80 cursor-pointer transition-all relative active:scale-95 flex items-center justify-center ${generatingAIComment ? "animate-pulse" : ""}`}
              title="Activate ARRIVOX AI Companion reply"
            >
              {generatingAIComment ? (
                <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
              )}
            </button>
          </div>

          {/* Bookmark Save */}
          <button
            onClick={handleSave}
            className="p-2.5 rounded-full border border-zinc-800 bg-[#161622]/60 hover:bg-[#1f1f31] transition-all cursor-pointer relative shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)] active:scale-95"
            title="Bookmarked posts"
          >
            <Bookmark className={`w-5 h-5 ${isSaved ? "text-amber-500 fill-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]" : "text-zinc-400"}`} />
          </button>
        </div>

        {/* Likes Count Indicator */}
        <div className="flex items-center space-x-1.5 text-xs text-zinc-300 font-extrabold font-mono uppercase tracking-wider pl-1">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>{post.likes.length} Likes</span>
          <span className="text-zinc-600">•</span>
          <span>{post.comments.length} Comments</span>
        </div>

        {/* Copy confirmation feedback message */}
        {showShareAlert && (
          <div className="py-1.5 px-3 rounded-lg border border-indigo-500/25 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold text-center pl-1.5 animate-[scaleUp_0.15s_ease-out]">
            🚀 Post referral link copied to clipboard!
          </div>
        )}

        {/* CAPTION ZONE */}
        <div className="pl-1 leading-normal.5">
          {isEditingCaption ? (
            <div className="space-y-2 mt-2">
              <textarea
                value={editedCaption}
                onChange={(e) => setEditedCaption(e.target.value)}
                className="w-full p-2.5 text-xs bg-[#171724] border border-zinc-800 text-zinc-200 rounded-lg focus:outline-none focus:border-indigo-500 resize-none"
                rows={3}
              />
              <div className="flex space-x-2 text-xs">
                <button
                  onClick={handleSaveCaption}
                  className="px-3 py-1 bg-indigo-600 rounded-md text-white font-extrabold cursor-pointer"
                >
                  Save
                </button>
                <button
                  onClick={() => setIsEditingCaption(false)}
                  className="px-3 py-1 bg-zinc-800 rounded-md text-zinc-400 font-extrabold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-300 leading-relaxed font-sans">
              <strong className="text-white font-extrabold font-mono tracking-tight mr-1.5">@{post.username}</strong>
              {post.caption || <span className="text-zinc-600 italic">No caption provided.</span>}
            </p>
          )}
        </div>

        {/* QUICK COMMENT INPUT BLOCK */}
        {currentUser && !isEditingCaption && (
          <form 
            onSubmit={(e) => {
              handleAddComment(e);
              setShowComments(true);
            }} 
            className="flex items-center space-x-2 pt-2.5 mt-1.5 border-t border-zinc-800/20"
          >
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a quick comment..."
              className="flex-1 px-3 py-1.5 rounded-xl border border-zinc-900 bg-[#0e0e14] text-xs text-white placeholder-zinc-550 focus:outline-none focus:border-indigo-500 transition-colors"
            />
            {commentText.trim() && (
              <button
                type="submit"
                className="text-xs font-mono font-extrabold text-indigo-400 hover:text-indigo-300 hover:scale-105 active:scale-95 transition-all px-2.5 py-1.5 cursor-pointer"
              >
                Post
              </button>
            )}
          </form>
        )}

      </div>

      {/* 4. EXPANDABLE NESTED COMMENTS RAIL COMPONENT */}
      {showComments && (
        <div className="p-4 bg-[#0d0d12]/98 border-t border-zinc-800/60 flex flex-col space-y-4 animate-[slideDown_0.2s_ease-out]">
          
          <div className="text-xs text-zinc-400 font-mono tracking-tight uppercase border-b border-zinc-800/40 pb-2 flex items-center space-x-1.5">
            <span>Conversations Inbox</span>
            <span className="text-zinc-600">•</span>
            <span className="text-[10px] text-zinc-500">{post.comments.length} units</span>
          </div>

          {/* Comment log */}
          <div className="max-h-60 overflow-y-auto space-y-3.5 pr-1 text-xs">
            {post.comments.length === 0 ? (
              <p className="text-zinc-500 py-4 italic text-center font-mono">No comments yet. Start the conversation!</p>
            ) : (
              post.comments.map((comment) => (
                <div key={comment._id} className="space-y-2 border-b border-zinc-900/40 pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 rounded-full p-0.5 bg-gradient-to-tr from-fuchsia-500 to-indigo-500 shadow-[0_0_4px_rgba(99,102,241,0.2)]">
                        <img 
                          src={comment.profilePic} 
                          alt={comment.username} 
                          className="w-full h-full object-cover rounded-full border border-black" 
                        />
                      </div>
                      <div className="space-y-0.5 mt-0.5 max-w-[85%]">
                        <div className="font-extrabold font-mono text-zinc-100">
                          @{comment.username}
                        </div>
                        <p className="text-zinc-300 font-sans leading-relaxed break-words">{comment.text}</p>
                        <div className="text-[9px] text-zinc-600 font-mono">
                          {new Date(comment.createdAt).toLocaleDateString()} at {new Date(comment.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                    </div>

                    {/* Reply to comment activator */}
                    {currentUser && (
                      <button
                        onClick={() => {
                          setActiveReplyCommentId(comment._id);
                          setReplyText(`@${comment.username} `);
                        }}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold px-2 py-0.5 rounded bg-indigo-500/5 hover:bg-indigo-500/10 cursor-pointer transition-colors"
                      >
                        Reply
                      </button>
                    )}
                  </div>

                  {/* Comment Replies cascading */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="pl-6 pt-1 space-y-2">
                      {comment.replies.map((reply) => (
                        <div key={reply._id} className="flex items-start space-x-2.5 p-2 rounded-lg bg-zinc-900/35 border-l border-indigo-500/40 relative">
                          <CornerDownRight className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                          <div className="w-6 h-6 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500">
                            <img 
                              src={reply.profilePic} 
                              alt={reply.username} 
                              className="w-full h-full object-cover rounded-full border border-black" 
                            />
                          </div>
                          <div>
                            <div className="font-extrabold font-mono text-zinc-300">
                              @{reply.username}
                            </div>
                            <p className="text-zinc-400 break-words font-sans">{reply.text}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline comment reply submission form */}
                  {activeReplyCommentId === comment._id && (
                    <form 
                      onSubmit={(e) => handleAddReply(e, comment._id)}
                      className="pl-6 pt-1.5 flex items-center space-x-2 animate-[slideDown_0.15s_ease-out]"
                    >
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Reply to @${comment.username}...`}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-zinc-800 bg-[#141420] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 font-mono"
                      />
                      <button
                        type="submit"
                        className="p-1.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  )}

                </div>
              ))
            )}
          </div>

          {/* New general comment input */}
          {currentUser && (
            <form onSubmit={handleAddComment} className="flex items-center space-x-2 pt-2 border-t border-zinc-800/40">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share your thoughts..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-zinc-800 bg-[#161622] text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500/80 focus:ring-2 focus:ring-indigo-600/10 transition-all font-mono"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-[#161622] hover:bg-[#20202e] border border-zinc-800 hover:border-indigo-500 text-indigo-400 transition-all cursor-pointer hover:scale-102"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}

        </div>
      )}

    </div>
  );
};
