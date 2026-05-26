import React, { useEffect, useRef, useState } from "react";
import { 
  Camera, 
  X, 
  Check, 
  RefreshCw, 
  Sparkles, 
  Loader2, 
  Zap, 
  Volume2, 
  VolumeX, 
  Download, 
  Send, 
  Image as ImageIcon 
} from "lucide-react";
import { api } from "../lib/api";

// Sound synthetization for auditory shutter feedback
const playShutterSound = () => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    
    // Shutter high-pass sound click
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(950, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.08);
    
    gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch (err) {
    console.warn("Web Audio shutter click initialization skipped:", err);
  }
};

interface FilterOption {
  id: string;
  name: string;
  css: string;
  twClass: string; // Tailwind representation wrapper for display carousel circles
}

const FILTERS: FilterOption[] = [
  { id: "normal", name: "Normal", css: "none", twClass: "" },
  { id: "sepia", name: "Vintage Sepia", css: "sepia(0.85) contrast(1.1) brightness(0.95)", twClass: "sepia contrast-110 brightness-95" },
  { id: "noir", name: "Midnight Noir", css: "grayscale(1) contrast(1.35) brightness(0.95)", twClass: "grayscale contrast-125 brightness-95" },
  { id: "neon", name: "Vapor Neon", css: "hue-rotate(270deg) saturate(1.8) contrast(1.15)", twClass: "hue-rotate-180 saturate-150" },
  { id: "cyber", name: "Cyber Lime", css: "hue-rotate(190deg) saturate(2.1) brightness(1.05)", twClass: "hue-rotate-210 saturate-200" },
  { id: "golden", name: "Golden Sunset", css: "saturate(1.4) sepia(0.25) hue-rotate(12deg) brightness(1.12)", twClass: "saturate-150 sepia-[0.25] hue-rotate-15" },
  { id: "toxic", name: "Invert Mutant", css: "invert(0.9) hue-rotate(150deg) saturate(1.8)", twClass: "invert hue-rotate-180" },
  { id: "romantic", name: "Candy Dream", css: "hue-rotate(320deg) saturate(1.6) brightness(1.08)", twClass: "hue-rotate-270 saturate-150" }
];

interface SnapchatCameraProps {
  onClose: () => void;
  onPostCreated?: () => void;
  onStoryShared?: () => void;
}

export const SnapchatCamera: React.FC<SnapchatCameraProps> = ({
  onClose,
  onPostCreated,
  onStoryShared
}) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [activeFilter, setActiveFilter] = useState<FilterOption>(FILTERS[0]);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>("");
  const [uploadType, setUploadType] = useState<"post" | "story">("post");
  
  // AI Caption drafting
  const [enhancingCaption, setEnhancingCaption] = useState<boolean>(false);
  const handleAIAutoCaption = async () => {
    setEnhancingCaption(true);
    try {
      const activeDraft = caption.trim() || `Taking in the vibe with the gorgeous ${activeFilter.name} filter on ARRIVOX!`;
      const res = await api.ai.enhanceCaption(activeDraft);
      setCaption(res.enhanced);
    } catch (err: any) {
      console.error(err);
    } finally {
      setEnhancingCaption(false);
    }
  };

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement>(null);

  // Hook up camera stream when active
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    setErrorText(null);

    async function startCam() {
      try {
        if (stream) {
          stream.getTracks().forEach((track) => track.stop());
        }

        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: facingMode,
            width: { ideal: 720 },
            height: { ideal: 720 }
          },
          audio: false
        });

        // Test if component is unmounted
        activeStream = mediaStream;
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(err => {
            console.error("Video play promise rejected:", err);
          });
        }
        setCameraActive(true);
      } catch (err: any) {
        console.error("Camera access failed:", err);
        setErrorText("Web camera access was denied or is offline. Please enable camera in your browser permission bar.");
        setCameraActive(false);
      }
    }

    startCam();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [facingMode]);

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    
    // Play sound and trigger screen flash animation
    if (soundEnabled) {
      playShutterSound();
    }
    
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 200);

    const videoEl = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = videoEl.videoWidth || 640;
    canvas.height = videoEl.videoHeight || 640;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      // Set Snapchat filter on the canvas drawing context directly to make it permanent!
      if (activeFilter.id !== "normal") {
        ctx.filter = activeFilter.css;
      }
      
      // If user camera, mirror it horizontally for maximum natural vibe
      if (facingMode === "user") {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }

      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          setCapturedBlob(blob);
          setCapturedUrl(url);
          
          // Stop camera stream tracks to avoid overhead
          if (stream) {
            stream.getTracks().forEach((track) => track.stop());
            setStream(null);
          }
        }
      }, "image/jpeg", 0.9);
    }
  };

  const handleRetake = async () => {
    // Revoke old blob url
    if (capturedUrl) {
      URL.revokeObjectURL(capturedUrl);
    }
    setCapturedBlob(null);
    setCapturedUrl(null);
    setCaption("");
    setErrorText(null);

    // Restart camera stream
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 720 },
          height: { ideal: 720 }
        },
        audio: false
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
    } catch (err) {
      console.error(err);
      setErrorText("Failed to recapture webcam feed.");
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capturedBlob) return;

    setSubmitting(true);
    setErrorText(null);

    try {
      const timestamp = Date.now();
      const file = new File([capturedBlob], `snapchat_${timestamp}.jpg`, { type: "image/jpeg" });
      const fd = new FormData();

      if (uploadType === "story") {
        // Publish to 24-hour Story
        fd.append("media", file);
        await api.stories.create(fd);
        if (onStoryShared) onStoryShared();
      } else {
        // Publish to Feed Post
        fd.append("caption", caption.trim() || `Captured on Arrivox Snap camera using ${activeFilter.name} filter! ✨`);
        fd.append("images", file);
        await api.posts.create(fd);
        if (onPostCreated) onPostCreated();
      }

      // Cleanup & close
      handleCloseAndCleanup();
    } catch (err: any) {
      console.error(err);
      setErrorText(err.message || "Failed to publish photo. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseAndCleanup = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    if (capturedUrl) {
      URL.revokeObjectURL(capturedUrl);
    }
    onClose();
  };

  // Mock photo helper in case user has no physical camera device
  const handleUseMockPhoto = () => {
    setSubmitting(true);
    // Draw a fancy gradient canvas to simulate a beautiful placeholder snapped picture
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 640;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 640, 640);
      grad.addColorStop(0, "#4f46e5");
      grad.addColorStop(0.5, "#9333ea");
      grad.addColorStop(1, "#ec4899");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 640);

      // Draw artistic elements
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.beginPath();
      ctx.arc(320, 320, 180, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ARRIVOX Snapchat-type Cam", 320, 290);
      ctx.font = "normal 18px monospace";
      ctx.fillStyle = "#e0e7ff";
      ctx.fillText(`Active filter: ${activeFilter.name}`, 320, 335);
      ctx.fillText(`Device fallback mode ●`, 320, 370);

      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          setCapturedBlob(blob);
          setCapturedUrl(url);
        }
        setSubmitting(false);
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4 backdrop-blur-md select-none animate-[fadeIn_0.25s_ease-out]" id="snapchat-camera-root">
      
      {/* 1. Main viewport Frame Card */}
      <div className="relative w-full max-w-lg bg-[#0c0c12] border border-zinc-800 rounded-3xl overflow-hidden flex flex-col shadow-[0_20px_50px_rgba(0,0,0,0.85)] max-h-[92vh]">
        
        {/* Flash screen overlay animation */}
        {isFlashing && (
          <div className="absolute inset-0 z-40 bg-white pointer-events-none transition-opacity duration-150" />
        )}

        {/* Top Control Rail Bar */}
        <div className="absolute top-0 inset-x-0 p-4 z-20 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-405 animate-pulse" />
            <span className="text-[10px] font-mono tracking-widest font-extrabold uppercase text-yellow-400 flex items-center">
              <Sparkles className="w-3 h-3 mr-1" />
              Arrivox Snap Cam
            </span>
          </div>

          <div className="flex items-center space-x-3 text-white">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 rounded-full bg-black/50 border border-zinc-800/60 hover:bg-zinc-900 transition-colors cursor-pointer text-zinc-300"
              title={soundEnabled ? "Mute clicks" : "Unmute clicks"}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-zinc-550" />}
            </button>
            <button
              onClick={handleCloseAndCleanup}
              className="p-2 rounded-full bg-black/50 border border-zinc-800/60 hover:bg-rose-955 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Interactive Snapshot Capture OR Review Port */}
        <div className="relative w-full aspect-square bg-zinc-950 flex items-center justify-center overflow-hidden">
          {!capturedUrl ? (
            // Stream feed
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                className={`w-full h-full object-cover transition-all duration-300 ${
                  facingMode === "user" ? "scale-x-[-1]" : ""
                }`}
                style={{ filter: activeFilter.css }}
              />
              
              {!cameraActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center select-none bg-zinc-900/60">
                  <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-3.5" />
                  <p className="text-xs text-zinc-400 font-mono">Initializing video stream capture...</p>
                  <button
                    onClick={handleUseMockPhoto}
                    className="mt-5 px-4 py-2 bg-gradient-to-r from-yellow-400 to-amber-500 hover:brightness-110 text-black text-[11px] font-extrabold uppercase tracking-widest rounded-xl transition-all cursor-pointer border border-amber-300/40"
                  >
                    Use Mock Filter Frame 🎨
                  </button>
                </div>
              )}
            </div>
          ) : (
            // Review Captured Picture
            <div className="relative w-full h-full bg-zinc-900">
              <img
                src={capturedUrl}
                alt="Captured Snap"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-full bg-black/50 border border-zinc-800 text-[10px] text-zinc-300 font-mono flex items-center">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-indigo-400" />
                <span>Snap Filter Applied: {activeFilter.name}</span>
              </div>
            </div>
          )}
        </div>

        {/* Error message logs inside viewport widget */}
        {errorText && (
          <div className="bg-rose-500/10 border-t border-b border-rose-500/20 text-rose-400 text-[11px]/relaxed px-4 py-2.5 text-center font-mono">
            ⚠️ {errorText}
          </div>
        )}

        {/* 3. Snapchat Filter Carousel & Shutter Capture layout */}
        {!capturedUrl ? (
          <div className="p-4 bg-[#09090f] flex flex-col items-center space-y-4">
            
            {/* Snapchat-style filters list */}
            <div className="w-full">
              <label className="text-[10px] text-zinc-550 font-mono uppercase tracking-wider block text-center mb-2.5">
                ● Live Snapchat Filters Panel ●
              </label>
              <div className="flex items-center space-x-3 overflow-x-auto py-1 px-2 no-scrollbar justify-start md:justify-center">
                {FILTERS.map((filter) => {
                  const isActive = activeFilter.id === filter.id;
                  return (
                    <button
                      key={filter.id}
                      onClick={() => setActiveFilter(filter)}
                      className={`flex flex-col items-center shrink-0 space-y-1.5 p-1 group border-2 rounded-2xl transition-all cursor-pointer ${
                        isActive 
                          ? "border-yellow-400 bg-yellow-500/5 scale-102" 
                          : "border-zinc-850 hover:border-zinc-700 bg-zinc-900/30"
                      }`}
                      style={{ minWidth: "72px" }}
                    >
                      {/* Filter Demo Sphere */}
                      <div className={`w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 transition-transform flex items-center justify-center overflow-hidden ${
                        isActive ? "scale-105" : "group-hover:scale-105"
                      }`}>
                        <div className={`w-full h-full bg-indigo-900/45 ${filter.twClass}`} style={{ filter: filter.css }} />
                      </div>
                      <span className="text-[9px] font-extrabold font-mono text-zinc-400 group-hover:text-zinc-200">
                        {filter.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shutter Capture action button circle row */}
            <div className="flex items-center justify-center space-x-12 pt-3 w-full border-t border-zinc-900/60">
              <button
                onClick={toggleFacingMode}
                className="p-3.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-transform active:scale-90 cursor-pointer"
                title="Switch Camera lens"
              >
                <RefreshCw className="w-4.5 h-4.5" />
              </button>

              {/* Big round double ring shutter button click */}
              <button
                onClick={capturePhoto}
                className="relative w-20 h-20 rounded-full bg-white p-1 hover:brightness-105 active:scale-92 transition-all shadow-[0_0_20px_rgba(255,255,255,0.4)] flex items-center justify-center cursor-pointer"
                title="Take photo"
              >
                <div className="w-full h-full rounded-full border-4 border-[#09090f] bg-gradient-to-r from-red-500 via-rose-500 to-purple-650 flex items-center justify-center">
                  <Camera className="w-7 h-7 text-white drop-shadow-md" />
                </div>
              </button>

              <button
                onClick={handleUseMockPhoto}
                className="p-3.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-transform active:scale-95 cursor-pointer"
                title="Mock Photo Generator"
              >
                <Zap className="w-4.5 h-4.5 text-yellow-500" />
              </button>
            </div>

          </div>
        ) : (
          // Captured review & submit flow
          <div className="p-5 bg-[#09090f] flex flex-col space-y-4">
            
            {/* Target choice (Post feed vs. 24h story) */}
            <div>
              <label className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest pl-0.5 block mb-2">
                DEPLOY TARGET SOURCE
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setUploadType("post")}
                  className={`py-3.5 px-4 rounded-xl border font-bold text-xs font-mono tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                    uploadType === "post"
                      ? "bg-indigo-600 border-indigo-500 text-white shadow-[0_4px_10px_rgba(99,102,241,0.3)]"
                      : "bg-[#14141e] border-zinc-800 text-zinc-400 hover:bg-[#1a1a27] hover:border-zinc-700"
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ARRIVOX Post</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUploadType("story")}
                  className={`py-3.5 px-4 rounded-xl border font-bold text-xs font-mono tracking-wider flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                    uploadType === "story"
                      ? "bg-gradient-to-r from-pink-600 to-purple-600 border-pink-500 text-white shadow-[0_4px_10px_rgba(219,39,119,0.3)]"
                      : "bg-[#14141e] border-zinc-800 text-zinc-400 hover:bg-[#1a1a27] hover:border-zinc-700"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>24H Stories feed</span>
                </button>
              </div>
            </div>

            {/* Optional Caption Description */}
            {uploadType === "post" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-0.5 mb-1">
                  <label className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider block">
                    CAPTION / EXPRESSION
                  </label>
                  <button
                    type="button"
                    onClick={handleAIAutoCaption}
                    disabled={enhancingCaption}
                    className="text-[9px] text-indigo-400 font-extrabold font-mono hover:text-indigo-300 flex items-center space-x-1 hover:underline cursor-pointer disabled:opacity-40"
                  >
                    {enhancingCaption ? (
                      <>
                        <Loader2 className="w-2.5 h-2.5 animate-spin mr-1 animate-spin" />
                        <span>Drafting...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-2.5 h-2.5 text-indigo-400 mr-1 animate-pulse" />
                        <span>✨ Generate AI Caption</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Express your filter dynamic moment..."
                  rows={2}
                  className="w-full px-3 py-2 text-xs text-white placeholder-zinc-550 border border-zinc-805 bg-[#12121b] rounded-xl focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>
            )}

            {/* Quick deployment triggers */}
            <div className="flex items-center space-x-3 pt-2">
              <button
                onClick={handleRetake}
                disabled={submitting}
                className="flex-1 py-3 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-xl text-xs font-bold uppercase transition-colors cursor-pointer disabled:opacity-50"
              >
                Retake Frame
              </button>

              <button
                onClick={handlePublish}
                disabled={submitting}
                className="flex-1 py-3 text-white rounded-xl text-xs font-extrabold uppercase transition-all shadow-md cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1.5 active:translate-y-0.5"
                style={{
                  background: uploadType === "story" 
                    ? "linear-gradient(to right, #db2777, #9333ea)" 
                    : "linear-gradient(to right, #4f46e5, #6366f1)"
                }}
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Share Moment</span>
                    <Check className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
