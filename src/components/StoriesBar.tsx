import React from "react";
import { StoryGroup } from "../types";
import { Plus, Sparkles, Camera } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface StoriesBarProps {
  groups: StoryGroup[];
  onOpenStory: (index: number) => void;
  onUploadStoryTrigger: () => void;
  onCameraTrigger?: () => void;
}

export const StoriesBar: React.FC<StoriesBarProps> = ({
  groups,
  onOpenStory,
  onUploadStoryTrigger,
  onCameraTrigger
}) => {
  const { user: currentUser } = useAuth();
  
  // Find if current user has active stories
  const myGroupIdx = groups.findIndex(g => g.userId === currentUser?._id);
  const myStoriesGroup = myGroupIdx !== -1 ? groups[myGroupIdx] : null;

  return (
    <div className="bg-[#12121a]/60 border-2 border-zinc-800/80 rounded-2xl p-4 shadow-[0_10px_25px_rgba(0,0,0,0.4)] relative flex items-center space-x-4 overflow-x-auto select-none no-scrollbar">
      
      {/* Glow highlight */}
      <div className="absolute top-0 right-1/4 w-24 h-1 bg-gradient-to-r from-fuchsia-500 to-indigo-500 blur-sm"></div>

      {/* 1. Snapchat Filter Camera Circle Trigger */}
      {onCameraTrigger && (
        <div className="flex flex-col items-center space-y-1.5 shrink-0">
          <button
            onClick={onCameraTrigger}
            className="w-14 h-14 rounded-full bg-gradient-to-tr from-yellow-400 via-amber-500 to-orange-550 p-0.5 cursor-pointer hover:scale-105 transition-transform flex items-center justify-center shadow-[0_0_12px_rgba(245,158,11,0.4)]"
          >
            <div className="w-full h-full bg-[#111116] rounded-full flex items-center justify-center text-yellow-450 hover:text-yellow-405">
              <Camera className="w-6 h-6 animate-pulse" />
            </div>
          </button>
          <span className="text-[11px] font-extrabold font-mono text-yellow-500">Snap Cam</span>
        </div>
      )}

      {/* 2. Add My Story Shortcut Circle button */}
      <div className="flex flex-col items-center space-y-1.5 shrink-0">
        <div className="relative group">
          {myStoriesGroup ? (
            <div 
              onClick={() => onOpenStory(myGroupIdx)}
              className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-fuchsia-500 via-purple-500 to-amber-500 cursor-pointer hover:scale-105 transition-transform"
            >
              <img 
                src={currentUser?.profilePic} 
                alt="My profile stories" 
                className="w-full h-full object-cover rounded-full border border-[#111116]" 
              />
            </div>
          ) : (
            <div 
              onClick={onUploadStoryTrigger}
              className="w-14 h-14 rounded-full bg-[#171725] border-2 border-zinc-700/60 flex items-center justify-center cursor-pointer hover:border-indigo-500 text-zinc-400 hover:text-indigo-400 hover:scale-105 transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)]"
              title="Add a new story"
            >
              {currentUser?.profilePic ? (
                <img 
                  src={currentUser.profilePic} 
                  alt="My profile" 
                  className="w-full h-full object-cover rounded-full border border-[#111116] opacity-70 group-hover:opacity-90" 
                />
              ) : (
                <Plus className="w-6 h-6" />
              )}
            </div>
          )}

          {/* Quick Plus Badge */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onUploadStoryTrigger();
            }}
            className="absolute bottom-0 right-0 w-5.5 h-5.5 rounded-full bg-gradient-to-r from-indigo-505 via-indigo-600 to-purple-600 text-white flex items-center justify-center border-2 border-zinc-950 text-xs shadow-md shadow-black active:scale-95 cursor-pointer hover:scale-110 transition-transform"
            title="Create new story"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <span className="text-[11px] font-extrabold font-mono text-zinc-400">My Story</span>
      </div>

      {/* 2. List Other Active Stories circle rows */}
      {groups
        .map((group, originalIdx) => ({ group, originalIdx }))
        .filter(({ group }) => group.userId !== currentUser?._id)
        .map(({ group, originalIdx }) => (
          <div 
            key={group.userId} 
            onClick={() => onOpenStory(originalIdx)}
            className="flex flex-col items-center space-y-1.5 shrink-0 cursor-pointer group"
          >
            <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-fuchsia-500 via-purple-500 to-amber-500 group-hover:scale-105 transition-transform shadow-[0_0_10px_rgba(236,72,153,0.3)]">
              <img 
                src={group.profilePic} 
                alt={group.username} 
                className="w-full h-full object-cover rounded-full border border-[#111116]" 
              />
            </div>
            <span className="text-[11px] font-bold font-mono text-zinc-300 max-w-[64px] truncate">
              @{group.username}
            </span>
          </div>
        ))
      }

      {/* Empty placeholder */}
      {groups.filter(g => g.userId !== currentUser?._id).length === 0 && (
        <div className="flex-1 flex items-center justify-center py-2 text-zinc-500 italic text-[11px] font-mono tracking-wide">
          <Sparkles className="w-3.5 h-3.5 mr-1.5 text-zinc-650 animate-pulse" />
          <span>Active story circles will appear here</span>
        </div>
      )}

    </div>
  );
};
