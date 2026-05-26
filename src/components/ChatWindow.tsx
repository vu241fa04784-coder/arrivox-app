import React, { useState, useEffect, useRef } from "react";
import { User, Message } from "../types";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { 
  ArrowLeft, 
  Send, 
  Image as ImageIcon, 
  Check, 
  CheckCheck, 
  Smile, 
  Sparkles, 
  Loader2, 
  Paperclip,
  Trash
} from "lucide-react";

interface ChatWindowProps {
  partner: User;
  onBack: () => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ partner, onBack }) => {
  const { user: currentUser } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [inputText, setInputText] = useState<string>("");

  // Attachment states
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  
  const [sending, setSending] = useState<boolean>(false);

  const listEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Poll for messages every 2.5 seconds to build a real-time style UI
  useEffect(() => {
    fetchMessages(true);

    const interval = setInterval(() => {
      fetchMessages(false);
    }, 2500);

    return () => {
      clearInterval(interval);
    };
  }, [partner._id]);

  // Scroll to bottom on load/new messages
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchMessages = async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const res = await api.messages.getLog(partner._id);
      setMessages(res.messages);
    } catch (err) {
      console.error("Error fetching chat logs:", err);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const scrollToBottom = () => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setMediaFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !mediaFile) || sending || !currentUser) return;

    setSending(true);
    try {
      const fd = new FormData();
      fd.append("receiverId", partner._id);
      fd.append("text", inputText.trim());
      if (mediaFile) {
        fd.append("media", mediaFile);
      }

      const res = await api.messages.send(fd);
      
      // Append locally for immediate updates
      setMessages((prev) => [...prev, res.message]);
      setInputText("");
      setMediaFile(null);
      setMediaPreview(null);
    } catch (err) {
      console.error("Failed to transmit chat message:", err);
    } finally {
      setSending(false);
    }
  };

  // Quick Emoji Injector
  const handleInjectEmoji = (emoji: string) => {
    setInputText((prev) => prev + emoji);
  };

  const popularEmojis = ["🔥", "💖", "😂", "👍", "🙌", "💀", "😮", "🎉"];

  return (
    <div className="flex flex-col h-[82vh] md:h-[86vh] bg-[#0c0c11] border-2 border-zinc-800/80 rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.8)] animate-[scaleUp_0.2s_ease-out]">
      
      {/* 1. CHAT HEADER BAR */}
      <div className="flex items-center justify-between p-4 bg-[#121219] border-b border-zinc-800/60 shadow-[0_4px_12px_rgba(0,0,0,0.4)]">
        <div className="flex items-center space-x-3">
          <button 
            type="button"
            onClick={onBack}
            className="p-1.5 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {/* User Partner Badge */}
          <div className="w-9 h-9 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 to-purple-500">
            <img 
              src={partner.profilePic} 
              alt={partner.username} 
              className="w-full h-full object-cover rounded-full border border-black" 
            />
          </div>
          <div>
            <div className="text-sm font-extrabold text-white font-mono tracking-tight flex items-center space-x-1">
              <span>@{partner.username}</span>
              <Sparkles className="w-3 h-3 text-indigo-400" />
            </div>
            <div className="text-[10px] text-zinc-500 font-mono flex items-center space-x-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${partner.username.charCodeAt(0) % 2 === 0 ? "bg-emerald-500" : "bg-zinc-600 animate-pulse"}`}></span>
              <span>{partner.fullName || "Arrivox User"}</span>
            </div>
          </div>
        </div>

        {/* Dynamic status */}
        <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2.5 py-1 rounded-full font-mono uppercase tracking-widest leading-none font-bold">
          SECURE P2P
        </span>
      </div>

      {/* 2. CHAT SCROLLING HISTORIC CHANNELS */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#0a0a0f] relative custom-scrollbar">
        
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/10">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500/60 font-mono text-xl select-none">
              ✉
            </div>
            <h3 className="text-zinc-400 font-extrabold text-xs tracking-wider uppercase">End-to-End Crypt</h3>
            <p className="text-zinc-600 text-xs max-w-xs font-sans">
              Deploy your first message. Messages and attachments persist secure server side.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = currentUser ? m.senderId === currentUser._id : false;
            return (
              <div 
                key={m._id} 
                className={`flex flex-col max-w-[80%] ${isMe ? "ml-auto items-end" : "mr-auto items-start"} animate-[fadeIn_0.15s_ease-out]`}
              >
                
                {/* Image attachment rendering inside check if available */}
                {m.mediaUrl && (
                  <div className="mb-1.5 rounded-xl border border-zinc-800 overflow-hidden shadow-md cursor-pointer hover:brightness-105 transition-all max-w-[240px]">
                    <img 
                      src={m.mediaUrl} 
                      alt="Private Attachment inline" 
                      className="w-full h-auto object-contain max-h-48"
                    />
                  </div>
                )}

                {/* Bubble Text Body */}
                {m.text && (
                  <div 
                    className={`px-4 py-2.5 rounded-2xl text-xs font-sans shadow-md select-text ${
                      isMe 
                        ? "bg-gradient-to-r from-indigo-505 via-indigo-600 to-indigo-700 text-white border-b-2 border-indigo-805 rounded-br-none" 
                        : "bg-[#161623] text-zinc-200 border border-zinc-800 rounded-bl-none"
                    }`}
                  >
                    <p className="leading-relaxed break-all whitespace-pre-wrap">{m.text}</p>
                  </div>
                )}

                {/* Sub Metadata (Timestamp + Seen Status Checks) */}
                <div className="flex items-center space-x-1 mt-1 text-[9px] text-zinc-650 pl-1 font-mono">
                  <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  {isMe && (
                    <span className="shrink-0">
                      {m.seen ? (
                        <CheckCheck className="w-3.5 h-3.5 text-indigo-400" />
                      ) : (
                        <Check className="w-3.5 h-3.5 text-zinc-600" />
                      )}
                    </span>
                  )}
                </div>

              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* 3. ATTACHMENT ACTION BAR */}
      {mediaPreview && (
        <div className="px-4 py-3 border-t border-zinc-800/40 bg-[#12121c] flex items-center justify-between animate-[slideUp_0.15s_ease-out]">
          <div className="flex items-center space-x-3 p-1 rounded-lg bg-zinc-950/50 border border-zinc-800">
            <img src={mediaPreview} alt="Pending upload preview" className="w-10 h-10 object-cover rounded-md" />
            <div>
              <span className="text-[10px] text-zinc-400 font-mono block">Selected Attachment</span>
              <span className="text-[9px] text-indigo-400 font-mono block">Ready to deploy</span>
            </div>
          </div>
          <button
            onClick={() => {
              setMediaFile(null);
              setMediaPreview(null);
            }}
            className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-full transition-colors cursor-pointer"
            title="Clean Attachment"
          >
            <Trash className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4. CHAT INPUT BAR WITH POPULAR QUICK EMOJIS */}
      <div className="p-4 bg-[#101017] border-t border-zinc-850">
        
        {/* Popular Quick Emolis bar */}
        <div className="flex space-x-1.5 mb-3 flex-wrap">
          {popularEmojis.map(emoji => (
            <button
              key={emoji}
              type="button"
              onClick={() => handleInjectEmoji(emoji)}
              className="text-[13px] px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-850 hover:border-zinc-700 active:scale-95 transition-all text-center cursor-pointer select-none"
            >
              {emoji}
            </button>
          ))}
        </div>

        {/* Input area */}
        <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
          
          {/* File input cloner single */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-indigo-500 text-zinc-400 hover:text-indigo-400 transition-all cursor-pointer relative active:scale-95 shadow-[inset_0_1px_1px_rgba(255,255,255,0.01)]"
            title="Attach file"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <input 
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Secure chat message..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-zinc-820 bg-zinc-900/60 text-xs text-white placeholder-zinc-550 focus:outline-none focus:border-indigo-500/80 focus:ring-2 focus:ring-indigo-600/10 font-mono shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)]"
          />

          {/* Submit Key with 3D tactile press */}
          <button
            type="submit"
            disabled={sending || (!inputText.trim() && !mediaFile)}
            className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 border-b-2 border-indigo-700 hover:brightness-110 text-white shadow-lg active:border-b-0 active:translate-y-0.5 transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>

        </form>

      </div>

    </div>
  );
};
