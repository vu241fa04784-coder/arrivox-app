import React, { useState, useRef } from "react";
import { api } from "../lib/api";
import { Image as ImageIcon, X, Send, Film, Sparkles, Loader2, FilePlus } from "lucide-react";

interface PostUploadModalProps {
  onSuccess: () => void;
  onCameraRequest?: () => void;
}

export const PostUploadModal: React.FC<PostUploadModalProps> = ({ onSuccess, onCameraRequest }) => {
  const [caption, setCaption] = useState<string>("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // AI enhancing states
  const [enhancingCaption, setEnhancingCaption] = useState<boolean>(false);

  const handleEnhanceCaption = async () => {
    if (!caption.trim()) {
      setErrorMsg("Please write a draft in the caption field first!");
      return;
    }
    setEnhancingCaption(true);
    setErrorMsg(null);
    try {
      const res = await api.ai.enhanceCaption(caption.trim());
      setCaption(res.enhanced);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to communicate with Gemini AI.");
    } finally {
      setEnhancingCaption(false);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files) as File[];
      addFiles(filesArray);
    }
  };

  const addFiles = (files: File[]) => {
    setErrorMsg(null);
    const validFiles: File[] = [];
    const previews: string[] = [];

    files.forEach((file) => {
      // Allow only photos and reasonable videos
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        setErrorMsg("Only image or video files are supported.");
        return;
      }

      validFiles.push(file);
      previews.push(URL.createObjectURL(file));
    });

    setSelectedFiles((prev) => [...prev, ...validFiles]);
    setFilePreviews((prev) => [...prev, ...previews]);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      const filesArray = Array.from(e.dataTransfer.files) as File[];
      addFiles(filesArray);
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    // Clean up memory preview URL
    try {
      URL.revokeObjectURL(filePreviews[index]);
    } catch (_) {}
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      setErrorMsg("Please select at least one media frame.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const fd = new FormData();
    fd.append("caption", caption.trim());
    selectedFiles.forEach((file) => {
      fd.append("images", file);
    });

    try {
      await api.posts.create(fd);
      // Clear up states
      setCaption("");
      setSelectedFiles([]);
      filePreviews.forEach((url) => URL.revokeObjectURL(url));
      setFilePreviews([]);
      onSuccess();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to upload post to Arrivox. Please check media.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#12121a]/95 border-2 border-zinc-c00/80 rounded-2xl p-6 shadow-[0_15px_45px_rgba(0,0,0,0.65)] relative overflow-hidden">
      
      {/* Decorative Top Glow */}
      <div className="absolute top-0 left-1/3 w-32 h-1 bg-gradient-to-r from-purple-500 to-amber-500 blur-sm"></div>

      {/* Header */}
      <div className="flex items-center space-x-2 pb-4 border-b border-zinc-805 mb-5 select-none font-mono">
        <Sparkles className="w-5 h-5 text-purple-400" />
        <h3 className="text-sm text-zinc-100 font-extrabold uppercase tracking-widest">Share New Experience</h3>
      </div>

      {errorMsg && (
        <div className="mb-4 text-xs border border-rose-500/20 bg-rose-500/5 text-rose-400 p-3 rounded-xl animate-shake">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* DRAG AND DROP AREA */}
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className="h-44 border-2 border-dashed border-zinc-800 hover:border-purple-500/80 bg-[#161623]/65 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all p-4 group select-none shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]"
        >
          <div className="flex flex-col items-center space-y-1.5 text-zinc-550 group-hover:text-purple-400 transition-colors">
            <ImageIcon className="w-9 h-9 mb-1" />
            <span className="text-xs font-extrabold uppercase tracking-wider font-mono">Drag images/videos</span>
            <span className="text-[10px] font-sans font-medium">Or click to select multiple files</span>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFilesSelect}
            accept="image/*,video/*"
            multiple
            className="hidden"
          />
        </div>

        {/* SNAPCHAT CAMERA LAUNCHER OPTION */}
        {onCameraRequest && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCameraRequest();
            }}
            className="w-full py-2.5 bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-400 border border-dashed border-yellow-500/40 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
            <span>Or shoot with Snapchat Filter Cam 📸</span>
          </button>
        )}

        {/* FILE PREVIEWS BOX */}
        {filePreviews.length > 0 && (
          <div className="grid grid-cols-4 gap-2 py-2">
            {filePreviews.map((preview, index) => {
              const file = selectedFiles[index];
              const isVideo = file?.type.startsWith("video/");

              return (
                <div key={index} className="aspect-square bg-zinc-950 rounded-xl border border-zinc-800 overflow-hidden relative group">
                  {isVideo ? (
                    <video src={preview} className="w-full h-full object-cover pointer-events-none" />
                  ) : (
                    <img src={preview} alt="Thumbnail preview" className="w-full h-full object-cover" />
                  )}
                  
                  {/* Remove hover button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveFile(index);
                    }}
                    className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-rose-500 text-white rounded-full transition-colors cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>

                  <div className="absolute bottom-1 left-1 px-1 py-0.5 rounded bg-black/50 text-[8px] font-mono text-zinc-400">
                    {isVideo ? <Film className="w-2 h-2 inline mr-[2px]" /> : "Pic"} {index + 1}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* CAPTION BLOCK */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between pl-0.5">
            <label className="text-xs text-zinc-400 font-medium block font-mono">Caption Description</label>
            <button
              type="button"
              onClick={handleEnhanceCaption}
              disabled={enhancingCaption || !caption.trim()}
              className="text-[10px] text-purple-400 font-extrabold font-mono hover:text-purple-300 flex items-center space-x-1 border border-purple-500/20 bg-purple-500/5 px-2.5 py-1 rounded-xl hover:bg-purple-500/10 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
            >
              {enhancingCaption ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin mr-1" />
                  <span>Enhancing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3 h-3 text-purple-400 mr-1 animate-pulse" />
                  <span>✨ AI Optimize Draft</span>
                </>
              )}
            </button>
          </div>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a captivating bio or explanation for your post..."
            rows={3}
            className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-802 text-zinc-200 placeholder-zinc-550 focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-600/10 transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] resize-none text-xs font-sans"
          />
        </div>

        {/* Publish Key with 3D Tactile bevel */}
        <button
          type="submit"
          disabled={loading || selectedFiles.length === 0}
          className="w-full py-3.5 bg-gradient-to-r from-purple-505 via-purple-600 to-indigo-600 border-b-4 border-purple-800 text-white rounded-xl text-xs font-extrabold uppercase hover:brightness-110 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center space-x-2 shadow-lg cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Deploy To Arrivox</span>
              <Send className="w-3.5 h-3.5" />
            </>
          )}
        </button>

      </form>

    </div>
  );
};
