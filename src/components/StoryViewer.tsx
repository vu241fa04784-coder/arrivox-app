import React, { useState, useEffect, useRef } from "react";
import { StoryGroup } from "../types";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { X, Play, Pause, ChevronLeft, ChevronRight, Send, Flame, Trash2, Loader2 } from "lucide-react";

interface StoryViewerProps {
  groups: StoryGroup[];
  initialGroupIndex: number;
  onClose: () => void;
  onRefresh?: () => void;
}

export const StoryViewer: React.FC<StoryViewerProps> = ({
  groups,
  initialGroupIndex,
  onClose,
  onRefresh
}) => {
  const { user: currentUser } = useAuth();
  const [groupIndex, setGroupIndex] = useState<number>(initialGroupIndex);
  const [storyIndex, setStoryIndex] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [replyText, setReplyText] = useState<string>("");
  const [replySuccess, setReplySuccess] = useState<boolean>(false);

  // Story deletion state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [deletingStory, setDeletingStory] = useState<boolean>(false);

  const activeGroup = groups[groupIndex];
  const activeStory = activeGroup?.stories[storyIndex];
  const isMyStory = currentUser && activeStory && activeStory.userId === currentUser._id;

  const handleDeleteStory = async () => {
    if (!activeStory || !currentUser) return;
    setDeletingStory(true);
    try {
      await api.stories.delete(activeStory._id);
      if (onRefresh) onRefresh();

      setShowDeleteConfirm(false);
      setDeletingStory(false);

      // Safe transition: skip forward or exit if it was the last story
      if (activeGroup.stories.length > 1) {
        // Skip forward
        setTimeout(() => {
          handleNext();
        }, 100);
      } else {
        onClose();
      }
    } catch (err: any) {
      alert(err.message || "Failed to delete story.");
      setDeletingStory(false);
      setIsPaused(false);
    }
  };

  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const STORY_DURATION = 5000; // 5 seconds per story item
  const UPDATE_INTERVAL = 50; // update bar every 50ms

  // Reset indices if groupIndex changes
  useEffect(() => {
    setStoryIndex(0);
    setProgress(0);
  }, [groupIndex]);

  // Restart progress when storyIndex changes
  useEffect(() => {
    setProgress(0);
  }, [storyIndex]);

  // Handle the automatic slideshow progress bar
  useEffect(() => {
    if (!activeStory || isPaused || showDeleteConfirm || deletingStory) {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      return;
    }

    const increment = (UPDATE_INTERVAL / STORY_DURATION) * 100;

    progressIntervalRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          return 100;
        }
        return prev + increment;
      });
    }, UPDATE_INTERVAL);

    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };
  }, [activeStory, storyIndex, groupIndex, isPaused, showDeleteConfirm, deletingStory]);

  if (!activeGroup || !activeStory) {
    return null;
  }

  const handlePrev = () => {
    if (storyIndex > 0) {
      setStoryIndex(storyIndex - 1);
    } else if (groupIndex > 0) {
      setGroupIndex(groupIndex - 1);
    } else {
      // First story of the first group, wrap back or reset progress
      setProgress(0);
    }
  };

  const handleNext = () => {
    if (storyIndex < activeGroup.stories.length - 1) {
      setStoryIndex(storyIndex + 1);
    } else if (groupIndex < groups.length - 1) {
      setGroupIndex(groupIndex + 1);
    } else {
      // Reached the very end
      onClose();
    }
  };

  // Safe side effect to transition to next slide after render paints, preserving pure state updates
  useEffect(() => {
    if (progress >= 100) {
      handleNext();
    }
  }, [progress]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !currentUser) return;

    try {
      const fd = new FormData();
      fd.append("receiverId", activeGroup.userId);
      fd.append("text", `🔥 [Story Reply]: "${replyText.trim()}"`);
      
      await api.messages.send(fd);
      
      // Prompt alerts successfully
      setReplyText("");
      setReplySuccess(true);
      setTimeout(() => setReplySuccess(false), 2500);
      
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error("Failed to reply to story:", err);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#040407]/98 z-50 flex items-center justify-center p-0 sm:p-4 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]">
      
      {/* Outer Click helper to dismiss */}
      <div className="absolute inset-0 cursor-default" onClick={onClose}></div>

      {/* Main vertical viewer */}
      <div 
        className="relative w-full max-w-md h-full sm:h-[85vh] sm:rounded-2xl bg-black overflow-hidden flex flex-col justify-between shadow-[0_25px_60px_rgba(0,0,0,0.9)] border border-neutral-900"
        onClick={(e) => e.stopPropagation()} // stop click bubbling close
      >
        {/* Story custom absolute delete confirmation screen */}
        {showDeleteConfirm && (
          <div className="absolute inset-0 bg-[#07070c]/98 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center animate-[fadeIn_0.15s_ease-out] select-none">
            <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mb-4 text-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.15)]">
              <Trash2 className="w-6.5 h-6.5 animate-bounce" />
            </div>
            <h3 className="text-white text-base font-black font-mono tracking-wide uppercase mb-1.5">Wipe this Story?</h3>
            <p className="text-zinc-400 text-xs font-sans max-w-xs leading-relaxed mb-6">
              This fast-vanishing moment will be wiped from user feeds and companion chats permanently.
            </p>
            <div className="flex items-center space-x-3 w-full max-w-[240px]">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deletingStory}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold font-mono tracking-wide px-3 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteStory}
                disabled={deletingStory}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 border-b-2 border-rose-700 text-white text-xs font-black font-mono tracking-wide uppercase flex items-center justify-center space-x-1.5 hover:brightness-110 px-3 hover:-translate-y-0.5 active:translate-y-0 active:border-b-0 transition-all cursor-pointer disabled:opacity-40 shadow-[0_4px_12px_rgba(239,68,68,0.2)]"
              >
                {deletingStory ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Purging</span>
                  </>
                ) : (
                  <span>Purge</span>
                )}
              </button>
            </div>
          </div>
        )}
        
        {/* MEDIA BACKGROUND PANEL */}
        <div className="absolute inset-0 bg-zinc-950 flex items-center justify-center">
          {activeStory.mediaUrl.endsWith(".mp4") || activeStory.mediaUrl.endsWith(".mov") || activeStory.mediaUrl.endsWith(".webm") ? (
            <video 
              src={activeStory.mediaUrl} 
              autoPlay 
              loop
              muted
              className="w-full h-full object-contain"
            />
          ) : (
            <img 
              src={activeStory.mediaUrl} 
              alt="Story snapshot" 
              className="w-full h-full object-contain" 
            />
          )}
        </div>

        {/* TOP GLOW CONTENT RAIL */}
        <div className="relative z-10 p-3 bg-gradient-to-b from-black/80 to-transparent pt-4">
          
          {/* Segmented Timeline Progress Indicators */}
          <div className="flex space-x-1.5 mb-3.5">
            {activeGroup.stories.map((story, idx) => {
              let segmentProgress = 0;
              if (idx < storyIndex) {
                segmentProgress = 100;
              } else if (idx === storyIndex) {
                segmentProgress = progress;
              }

              return (
                <div key={story._id} className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-400 to-purple-500 rounded-full transition-all duration-[50ms]"
                    style={{ width: `${segmentProgress}%` }}
                  ></div>
                </div>
              );
            })}
          </div>

          {/* User ID Profile Header Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-full p-0.5 bg-gradient-to-tr from-fuchsia-500 to-indigo-500 shadow-[0_0_8px_rgba(236,72,153,0.4)]">
                <img 
                  src={activeGroup.profilePic} 
                  alt={activeGroup.username} 
                  className="w-full h-full object-cover rounded-full border border-black" 
                />
              </div>
              <div>
                <div className="text-sm font-extrabold text-white font-mono tracking-tight flex items-center space-x-1">
                  <span>@{activeGroup.username}</span>
                  <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
                </div>
                <div className="text-[10px] text-zinc-400 font-mono">
                  {new Date(activeStory.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </div>

            {/* Interaction controls */}
            <div className="flex items-center space-x-1.5">
              {isMyStory && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-1.5 rounded-full hover:bg-rose-500/20 text-rose-400 cursor-pointer transition-colors"
                  title="Delete Story"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>
              )}
              <button 
                type="button"
                onClick={() => setIsPaused(!isPaused)}
                className="p-1.5 rounded-full hover:bg-white/10 text-white cursor-pointer transition-colors"
                title={isPaused ? "Play" : "Pause"}
              >
                {isPaused ? <Play className="w-4.5 h-4.5" /> : <Pause className="w-4.5 h-4.5" />}
              </button>
              <button 
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full hover:bg-white/10 text-white cursor-pointer transition-colors"
                title="Dismiss"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        </div>

        {/* INVISIBLE LEFT/RIGHT SLIDE TRIGGERS FOR MOBILE AND DESKTOP CLICKING */}
        <div className="absolute inset-0 z-0 flex select-none">
          <div className="w-1/4 h-[75%] cursor-pointer" onClick={handlePrev}></div>
          <div className="w-2/4 h-[75%] cursor-pointer" onClick={() => setIsPaused(!isPaused)}></div>
          <div className="w-1/4 h-[75%] cursor-pointer" onClick={handleNext}></div>
        </div>

        {/* CHEVRONS FOR REASONABLE DESKTOP CLICKS */}
        <button 
          onClick={handlePrev}
          className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 sm:opacity-100 transition-opacity"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button 
          onClick={handleNext}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 sm:opacity-100 transition-opacity"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* BOTTOM STORY FEEDBACK SHUTTLE */}
        <div className="relative z-10 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
          {replySuccess ? (
            <div className="py-2 px-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 font-bold text-center text-xs animate-[scaleUp_0.2s_ease-out]">
              🚀 Story reply dispatched to private messages!
            </div>
          ) : (
            currentUser && currentUser._id !== activeGroup.userId && (
              <form onSubmit={handleSendReply} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onFocus={() => setIsPaused(true)}
                  onBlur={() => {
                    // Resume after tiny timeout to avoid immediate jump on tap
                    setTimeout(() => setIsPaused(false), 300);
                  }}
                  placeholder={`Send reply to @${activeGroup.username}...`}
                  className="flex-1 px-4 py-2.5 rounded-full border border-zinc-800 bg-[#161622]/80 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/60 transition-all font-mono"
                />
                <button
                  type="submit"
                  className="p-2.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 border-b-2 border-indigo-700 active:border-b-0 active:translate-y-0.5 text-white shadow-md active:shadow-now transition-all cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )
          )}
        </div>

      </div>
    </div>
  );
};
