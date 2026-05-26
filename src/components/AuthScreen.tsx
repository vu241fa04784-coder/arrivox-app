import React, { useState, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { ShieldCheck, UserPlus, LogIn, Sparkles, User, Image, Lock, AlertCircle, RefreshCw } from "lucide-react";

export const AuthScreen: React.FC = () => {
  const { login } = useAuth();
  const [isLoginMode, setIsLoginMode] = useState<boolean>(true);
  const [username, setUsername] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [fullName, setFullName] = useState<string>("");
  const [bio, setBio] = useState<string>("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearForm = () => {
    setUsername("");
    setPassword("");
    setFullName("");
    setBio("");
    setImageFile(null);
    setImagePreview(null);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setErrorMsg("Please provide both username and password keys.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      if (isLoginMode) {
        const res = await api.auth.login({ username, password });
        login(res.user, res.token);
      } else {
        const fd = new FormData();
        fd.append("username", username);
        fd.append("password", password);
        fd.append("fullName", fullName);
        fd.append("bio", bio);
        if (imageFile) {
          fd.append("profilePic", imageFile);
        }

        const res = await api.auth.register(fd);
        login(res.user, res.token);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Authentication attempt failed. Please check credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#040409] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,28,64,0.3),rgba(0,0,0,0))] flex flex-col items-center justify-center p-4">
      
      {/* Interactive Outer Glassmorphic Form Card with soft outer aura */}
      <div className="w-full max-w-[420px] bg-[#0c0d1e] border border-zinc-900/60 rounded-[2.5rem] p-7 md:p-9 shadow-[0_30px_70px_rgba(0,0,0,0.9)] shadow-[0_0_80px_rgba(30,58,138,0.15)] relative overflow-hidden select-none">
        
        {/* Abstract Colorful Speech-bubble sphere icon card */}
        <div className="flex flex-col items-center justify-center mb-6 mt-1">
          {/* Logo container block with premium dark back-glow shadow */}
          <div className="relative w-44 h-44 flex items-center justify-center filter drop-shadow-[0_0_25px_rgba(0,243,254,0.18)] select-none">
            
            {/* Extremely detailed high-fidelity SVG reproducing the Arrivox Speech Bubble Logo precisely */}
            <svg 
              viewBox="0 0 250 250" 
              className="w-full h-full"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                {/* Neon metallic continuous rainbow gradient for border */}
                <linearGradient id="rainbowBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00f3fe" />
                  <stop offset="20%" stopColor="#059669" />
                  <stop offset="40%" stopColor="#eab308" />
                  <stop offset="60%" stopColor="#f43f5e" />
                  <stop offset="85%" stopColor="#d946ef" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>

                {/* Bubble dark space metallic inner backdrop gradient */}
                <radialGradient id="bubbleBg" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#0f1129" />
                  <stop offset="60%" stopColor="#050616" />
                  <stop offset="100%" stopColor="#010207" />
                </radialGradient>

                {/* 3D Glass Sphere base gradient */}
                <radialGradient id="sphereGrad" cx="35%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#0ea5e9" />
                  <stop offset="35%" stopColor="#2563eb" />
                  <stop offset="70%" stopColor="#0f172a" />
                  <stop offset="100%" stopColor="#020617" />
                </radialGradient>

                {/* Golden & neon yellow ring sweep gradient */}
                <linearGradient id="neonSweep" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#a3e635" />
                  <stop offset="40%" stopColor="#facc15" />
                  <stop offset="75%" stopColor="#00f3fe" />
                  <stop offset="100%" stopColor="#ffffff" />
                </linearGradient>

                {/* Holographic metallic 'A' ribbons */}
                <linearGradient id="aRibbon1" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="50%" stopColor="#00f3fe" />
                  <stop offset="100%" stopColor="#ffffff" />
                </linearGradient>

                <linearGradient id="aRibbon2" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ec4899" />
                  <stop offset="50%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#00cfef" />
                </linearGradient>

                <linearGradient id="aRibbon3" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="40%" stopColor="#00f3fe" />
                  <stop offset="100%" stopColor="#3b82f6" opacity="0" />
                </linearGradient>

                {/* Drop shadow filter for 3D elements inside bubble */}
                <filter id="neonShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#00f3fe" floodOpacity="0.4"/>
                </filter>
                <filter id="intenseGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="8" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Background ambient stars around outer bubble shadow area */}
              <circle cx="35" cy="55" r="1.5" fill="#00f3fe" opacity="0.5" />
              <circle cx="215" cy="45" r="1.2" fill="#ff007f" opacity="0.6" />
              <circle cx="225" cy="180" r="1" fill="#eab308" opacity="0.4" />
              <circle cx="45" cy="195" r="1.5" fill="#38bdf8" opacity="0.5" />

              {/* Speech-bubble container shape with rounded corners & tail pointer */}
              <path 
                d="M 60,30 
                   H 190 
                   A 40,40 0 0,1 230,70 
                   V 155 
                   A 40,40 0 0,1 190,195 
                   H 96 
                   L 70,222 
                   V 195 
                   H 60 
                   A 40,40 0 0,1 20,155 
                   V 70 
                   A 40,40 0 0,1 60,30 Z" 
                fill="url(#bubbleBg)" 
                stroke="url(#rainbowBorder)" 
                strokeWidth="4"
              />

              {/* Glowing nebula particles inside the bubble */}
              <circle cx="75" cy="80" r="1" fill="#fff" opacity="0.7" />
              <circle cx="170" cy="70" r="1" fill="#38bdf8" opacity="0.8" />
              <circle cx="190" cy="140" r="1" fill="#ec4899" opacity="0.6" />
              <circle cx="65" cy="150" r="1" fill="#a3e635" opacity="0.7" />

              {/* Central Cosmic Globe sphere */}
              <g id="centralGlobe">
                {/* Blue dark globe base shadow */}
                <circle cx="125" cy="112" r="54" fill="url(#sphereGrad)" />
                
                {/* 3D Grid lines inside globe for tech/cyber look */}
                <path d="M 72,112 A 53,53 0 0,0 178,112" fill="none" stroke="#ffffff" strokeWidth="0.5" opacity="0.12" />
                <path d="M 125,59 A 53,53 0 0,0 125,165" fill="none" stroke="#ffffff" strokeWidth="0.5" opacity="0.12" />
                
                {/* Sweeping Neon Crescent Ribbon - Lower part of dynamic 'A' */}
                <path 
                  d="M 75,138 
                     C 72,125 80,105 105,92 
                     C 135,76 168,82 178,98 
                     C 165,85 130,85 108,98 
                     C 88,110 80,125 75,138 Z" 
                  fill="url(#aRibbon2)" 
                />

                {/* Sweeping Neon Crescent Ribbon - Main orbital ring from bottom-left to top-right */}
                {/* This ring is thick near left and tapers to a sharp thread in the upper-right */}
                <path 
                  d="M 70,122 
                     C 68,110 90,88 128,80 
                     C 152,75 174,80 184,90
                     C 170,82 145,80 122,86
                     C 90,94 74,108 70,122 Z"
                  fill="url(#neonSweep)"
                />

                {/* Neon Pink/Magenta glowing crossbar sweep of the stylized letter 'A' */}
                <path 
                  d="M 96,145 
                     C 92,138 108,125 130,125 
                     C 155,125 175,135 178,144 
                     C 170,135 150,130 130,130 
                     C 108,130 100,138 96,145 Z" 
                  fill="url(#aRibbon2)" 
                />

                {/* Elegant White-Blue Highlight curve giving glass lens reflections */}
                <path 
                  d="M 80,95 C 95,78 115,70 125,70 C 135,70 155,78 170,95 C 155,85 135,80 125,80 C 115,80 95,85 80,95 Z" 
                  fill="url(#aRibbon3)" 
                  opacity="0.8"
                />

                {/* Stylized dynamic 'A' Center core ribbon that shoots upwards to the star */}
                <path 
                  d="M 125,160 
                     L 142,105 
                     L 148,102
                     L 134,163
                     Z" 
                  fill="url(#aRibbon1)" 
                />
                
                {/* Central shining flare (bright white spark highlight with radial light rays) */}
                <g transform="translate(175, 87)">
                  {/* Outer glow flare */}
                  <circle cx="0" cy="0" r="10" fill="#00f3fe" opacity="0.3" filter="url(#intenseGlow)" />
                  <circle cx="0" cy="0" r="3" fill="#ffffff" />
                  
                  {/* Starburst spikes */}
                  <line x1="-12" y1="0" x2="12" y2="0" stroke="#ffffff" strokeWidth="1.2" />
                  <line x1="0" y1="-12" x2="0" y2="12" stroke="#ffffff" strokeWidth="1.2" />
                  <line x1="-6" y1="-6" x2="6" y2="6" stroke="#ffffff" strokeWidth="0.8" />
                  <line x1="-6" y1="6" x2="6" y2="-6" stroke="#ffffff" strokeWidth="0.8" />
                </g>
              </g>

              {/* Extra glass highlight reflections on the speech bubble overall surface */}
              <path 
                d="M 30,70 A 30,30 0 0,1 60,40 H 190 A 30,30 0 0,1 220,70" 
                fill="none" 
                stroke="#ffffff" 
                strokeWidth="1.5" 
                opacity="0.08" 
              />
            </svg>
          </div>

          {/* Arrivox Text matching the exact logo format from the image */}
          <span className="text-white font-sans text-2xl font-bold tracking-normal -mt-2">
            Arrivox
          </span>
          {/* Subtitle matching "Connect. Learn. Grow." */}
          <span className="text-zinc-400 font-sans text-[11px] font-medium tracking-[0.08em] mt-1.5 opacity-90">
            Connect. Learn. Grow.
          </span>
        </div>

        {/* Big styled ARRIVOX title branding matching image */}
        <h1 className="text-center text-[#59e3f9] text-3xl font-black tracking-widest uppercase mb-7 select-none">
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-indigo-300 to-fuchsia-400">
            ARRIVOX
          </span>
        </h1>

        {/* Action Error Alerts */}
        {errorMsg && (
          <div className="mb-5 flex items-start space-x-2.5 p-3 px-4 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-400 text-xs leading-normal animate-shake">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Submit Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* REGISTRATION FIELDS */}
          {!isLoginMode && (
            <div className="space-y-4 pb-1 animate-[slideDown_0.25s_ease-out]">
              
              {/* Profile Image input section */}
              <div className="flex flex-col items-center justify-center py-1">
                <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-2.5 self-start">Profile Pic (Optional)</span>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 rounded-full border border-dashed border-zinc-700 hover:border-purple-500 bg-[#0a0a14] flex flex-col items-center justify-center cursor-pointer overflow-hidden group relative transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)]"
                >
                  {imagePreview ? (
                    <>
                      <img src={imagePreview} alt="Preview Avatar" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                        <Image className="w-4 h-4 text-zinc-200" />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-zinc-500 group-hover:text-purple-400 transition-colors">
                      <Image className="w-5 h-5 mb-0.5" />
                      <span className="text-[9px] font-mono uppercase tracking-widest">Upload</span>
                    </div>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleImageChange} 
                    accept="image/*" 
                    className="hidden" 
                  />
                </div>
              </div>

              {/* Full Name field */}
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Display Name"
                  className="w-full h-12 px-5 rounded-2xl bg-white text-zinc-900 placeholder-zinc-400 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/80 transition-all font-sans font-medium"
                />
              </div>

              {/* Bio description */}
              <div className="space-y-1.5">
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about yourself (Bio)..."
                  rows={2}
                  className="w-full px-5 py-3 rounded-2xl bg-white text-zinc-900 placeholder-zinc-400 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/80 transition-all font-sans font-medium resize-none"
                />
              </div>

            </div>
          )}

          {/* Username / Email field in pure white background */}
          <div className="space-y-1.5">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isLoginMode ? "Enter Email" : "Enter Email or Handle"}
              autoComplete="username"
              className="w-full h-12 px-5 rounded-2xl bg-white text-zinc-900 placeholder-zinc-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all font-sans font-medium border-none"
            />
          </div>

          {/* Password field in pure white background */}
          <div className="space-y-1.5">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Password"
              autoComplete="current-password"
              className="w-full h-12 px-5 rounded-2xl bg-white text-zinc-900 placeholder-zinc-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all font-sans font-medium border-none"
            />
          </div>

          {/* Main login/register action button with gorgeous cyan-to-pink mockup gradient */}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 mt-4 rounded-2xl font-extrabold text-[#ffffff] bg-gradient-to-r from-[#00f5ff] via-[#ce77fa] to-[#ff60bc] hover:brightness-105 active:scale-[0.98] transition-all tracking-wide text-sm flex items-center justify-center space-x-2 cursor-pointer shadow-[0_8px_20px_rgba(215,90,250,0.25)]"
          >
            {loading ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <span>{isLoginMode ? "Login 🚀" : "Register Now 🎉"}</span>
              </>
            )}
          </button>

        </form>

        {/* Footer selector switch flow matching user's exact text */}
        <div className="mt-6 text-center select-none">
          {isLoginMode ? (
            <p className="text-xs text-zinc-400">
              Don’t have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setIsLoginMode(false);
                  setErrorMsg(null);
                }}
                className="text-[#00d2ff] font-bold hover:underline cursor-pointer bg-transparent border-none p-0 inline-block ml-0.5"
              >
                Register
              </button>
            </p>
          ) : (
            <p className="text-xs text-zinc-400">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => {
                  setIsLoginMode(true);
                  setErrorMsg(null);
                }}
                className="text-[#00d2ff] font-bold hover:underline cursor-pointer bg-transparent border-none p-0 inline-block ml-0.5"
              >
                Login
              </button>
            </p>
          )}
        </div>

      </div>

    </div>
  );
};
