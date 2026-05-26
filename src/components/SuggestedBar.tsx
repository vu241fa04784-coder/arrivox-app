import React, { useState, useEffect } from "react";
import { User } from "../types";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Sparkles, UserPlus, UserCheck, Flame, Search, ChevronRight } from "lucide-react";

interface SuggestedBarProps {
  onNavigateToUser: (username: string) => void;
  refreshTrigger?: number;
}

export const SuggestedBar: React.FC<SuggestedBarProps> = ({
  onNavigateToUser,
  refreshTrigger = 0
}) => {
  const { user: currentUser, refreshUser } = useAuth();
  const [suggestions, setSuggestions] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchSuggestions();
  }, [refreshTrigger]);

  const fetchSuggestions = async () => {
    try {
      const res = await api.auth.getSuggestions();
      setSuggestions(res.users);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async (userId: string) => {
    try {
      await api.auth.followUser(userId);
      await refreshUser();
      await fetchSuggestions();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return <div className="text-xs text-zinc-500 italic font-mono p-4">Aligning suggestion logs...</div>;
  }

  if (suggestions.length === 0) {
    return null; // Don't render anything if empty
  }

  return (
    <div className="bg-[#12121a]/80 border-2 border-zinc-800/80 rounded-2xl p-5 shadow-[0_12px_24px_rgba(0,0,0,0.5)]">
      
      {/* Header */}
      <div className="flex items-center space-x-2 pb-3.5 border-b border-zinc-800/40 mb-4 uppercase font-mono tracking-wider text-xs">
        <Sparkles className="w-4 h-4 text-indigo-400" />
        <span className="text-zinc-200 font-extrabold">Suggested For You</span>
      </div>

      {/* Grid list in columns on desktop / standard rows */}
      <div className="space-y-4">
        {suggestions.map((u) => (
          <div 
            key={u._id} 
            className="flex items-center justify-between p-2 rounded-xl bg-zinc-900/35 border border-zinc-850 hover:border-zinc-800 transition-all group"
          >
            <div 
              onClick={() => onNavigateToUser(u.username)}
              className="flex items-center space-x-3.5 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500">
                <img 
                  src={u.profilePic} 
                  alt={u.username} 
                  className="w-full h-full object-cover rounded-full border border-black" 
                />
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-white font-mono tracking-tight group-hover:text-indigo-400 transition-colors flex items-center space-x-1">
                  <span>@{u.username}</span>
                  <Flame className="w-3 h-3 text-amber-500" />
                </h4>
                <p className="text-[10px] text-zinc-500 truncate max-w-[120px] font-sans">
                  {u.fullName || "Arrivox creator"}
                </p>
              </div>
            </div>

            {/* Quick follow back interactor */}
            <button
              onClick={() => handleFollow(u._id)}
              className="p-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500 text-indigo-400 hover:text-white border border-indigo-500/20 shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95 text-[10px] font-extrabold flex items-center space-x-1 font-mono uppercase"
              title="Click to Follow"
            >
              <UserPlus className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

    </div>
  );
};
