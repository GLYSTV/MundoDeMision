"use client";

import React, { useEffect, useState } from "react";

interface SaltLogoProps {
  size?: "sm" | "md" | "lg";
  theme?: "dark" | "light";
  showTagline?: boolean;
}

export function SaltLogo({
  size = "md",
  theme = "dark",
  showTagline = false,
}: SaltLogoProps) {
  const iconDim =
    size === "sm" ? "w-8 h-8" : size === "lg" ? "w-14 h-14" : "w-10 h-10";
  const textSize =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-3xl sm:text-4xl"
      : "text-xl";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconDim} relative flex items-center justify-center rounded-xl bg-[#0A0A0D] border border-[#E50914]/40 shadow-[0_0_20px_rgba(229,9,20,0.3)] overflow-hidden shrink-0`}
      >
        <svg viewBox="0 0 64 64" className="w-3/4 h-3/4" fill="none">
          <path d="M14 14L48 32L14 50V14Z" fill="#E50914" />
          <path d="M14 14L31 32L14 50V14Z" fill="#FF2D3B" />
          <rect x="42" y="14" width="8" height="36" rx="3" fill="#FFFFFF" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <div
          className={`font-[family-name:var(--font-outfit)] font-extrabold tracking-tight flex items-center ${textSize}`}
        >
          <span className={theme === "light" ? "text-black" : "text-white"}>
            SALT
          </span>
          <span className="text-[#E50914] mx-0.5">-</span>
          <span className="bg-[#E50914] text-white px-1.5 py-0.5 rounded-md text-[0.72em] tracking-wider font-bold shadow-sm">
            PRO
          </span>
        </div>
        {showTagline && (
          <span
            className={`text-[10px] tracking-[0.22em] uppercase mt-1 font-semibold ${
              theme === "light" ? "text-neutral-600" : "text-neutral-400"
            }`}
          >
            Streaming Multimedia
          </span>
        )}
      </div>
    </div>
  );
}

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setFadingOut(true), 1750);
    const t2 = setTimeout(() => onFinish(), 2200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#060608] transition-opacity duration-500 ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Subtle Crimson Radial Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(229,9,20,0.22)_0%,rgba(6,6,8,0.96)_58%,#060608_100%)]" />

      <div className="relative z-10 flex flex-col items-center">
        <div className="animate-salt-pulse mb-6">
          <div className="w-24 h-24 rounded-3xl bg-[#0D0D12] border-2 border-[#E50914]/60 shadow-[0_0_50px_rgba(229,9,20,0.45)] flex items-center justify-center">
            <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none">
              <path d="M14 14L48 32L14 50V14Z" fill="#E50914" />
              <path d="M14 14L31 32L14 50V14Z" fill="#FF3240" />
              <rect x="42" y="14" width="8" height="36" rx="3" fill="#FFFFFF" />
            </svg>
          </div>
        </div>

        <div className="animate-salt-fade-up flex items-center font-[family-name:var(--font-outfit)] text-4xl sm:text-5xl font-extrabold tracking-tight">
          <span className="text-white">SALT</span>
          <span className="text-[#E50914] mx-1">-</span>
          <span className="bg-[#E50914] text-white px-3 py-1 rounded-xl text-3xl sm:text-4xl shadow-[0_0_25px_rgba(229,9,20,0.6)]">
            PRO
          </span>
        </div>

        <div className="mt-5 w-48 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#E50914] via-[#FF3340] to-white animate-salt-line origin-left" />
        </div>

        <p className="mt-4 text-xs uppercase tracking-[0.28em] text-neutral-400 font-medium">
          Cargando experiencia multimedia
        </p>

        <button
          type="button"
          onClick={onFinish}
          className="mt-8 text-xs text-neutral-500 hover:text-white transition-colors underline underline-offset-4"
        >
          Omitir intro
        </button>
      </div>
    </div>
  );
}
