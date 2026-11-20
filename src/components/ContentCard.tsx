"use client";

import React, { useState } from "react";
import { Play, Star, Tv, Film } from "lucide-react";
import type { Channel, EpgProgram, VodItem, WatchHistoryItem } from "@/types/media";

interface VodCardProps {
  item: VodItem;
  isFavorite: boolean;
  historyEntry?: WatchHistoryItem;
  theme: "dark" | "light";
  compact?: boolean;
  onSelect: (item: VodItem) => void;
  onToggleFavorite: (itemType: "vod", itemId: number) => void;
}

export function VodCard({
  item,
  isFavorite,
  historyEntry,
  theme,
  compact = false,
  onSelect,
  onToggleFavorite,
}: VodCardProps) {
  const [imgError, setImgError] = useState(false);

  const progressPct =
    historyEntry && historyEntry.durationSeconds > 0
      ? Math.min(
          100,
          Math.round(
            (historyEntry.positionSeconds / historyEntry.durationSeconds) * 100
          )
        )
      : 0;

  return (
    <div
      className={`group relative rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 cursor-pointer border ${
        theme === "light"
          ? "bg-white border-neutral-200 hover:border-[#E50914] shadow-sm hover:shadow-lg"
          : "bg-[#14141A] border-white/10 hover:border-[#E50914]/70 hover:shadow-[0_10px_30px_rgba(229,9,20,0.2)]"
      }`}
      onClick={() => onSelect(item)}
    >
      <div className={`${compact ? "aspect-[2/2.6]" : "aspect-[2/3]"} relative bg-black overflow-hidden`}>
        {item.posterUrl && !imgError ? (
          <img
            src={item.posterUrl}
            alt={item.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1A1A22] to-[#08080B] p-4 text-center">
            <Film className="w-10 h-10 text-[#E50914]/70 mb-2" />
            <span className="text-xs font-bold text-white/80 line-clamp-3">
              {item.title}
            </span>
          </div>
        )}

        {/* Dark gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

        {/* Quality Badge */}
        {item.quality && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/80 border border-white/15 text-[10px] font-bold text-white tracking-wide">
            {item.quality}
          </span>
        )}

        {/* Favorite Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite("vod", item.id);
          }}
          className={`absolute top-2.5 right-2.5 p-2 rounded-full backdrop-blur-md transition-colors ${
            isFavorite
              ? "bg-[#E50914] text-white"
              : "bg-black/60 text-white/80 hover:bg-[#E50914] hover:text-white"
          }`}
          title={isFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
        >
          <Star className={`w-3.5 h-3.5 ${isFavorite ? "fill-white" : ""}`} />
        </button>

        {/* Center Play Hover Indicator */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <div className="w-12 h-12 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-[0_0_25px_rgba(229,9,20,0.75)]">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </div>
        </div>

        {/* Bottom Progress Bar */}
        {progressPct > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
            <div
              className="h-full bg-[#E50914]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      <div className="p-3">
        <h3
          className={`text-sm font-bold truncate ${
            theme === "light" ? "text-neutral-900" : "text-white"
          }`}
        >
          {item.title}
        </h3>
        <div
          className={`flex items-center gap-2 text-[11px] mt-1 truncate ${
            theme === "light" ? "text-neutral-500" : "text-neutral-400"
          }`}
        >
          {item.year && <span>{item.year}</span>}
          {item.year && item.genre && <span>•</span>}
          <span className="truncate">
            {item.genre || (item.type === "series" ? "Serie" : "Película")}
          </span>
        </div>
      </div>
    </div>
  );
}

interface ChannelCardProps {
  channel: Channel;
  isFavorite: boolean;
  currentProgram?: EpgProgram;
  theme: "dark" | "light";
  isActive?: boolean;
  onPlay: (channel: Channel) => void;
  onToggleFavorite: (itemType: "channel", itemId: number) => void;
}

export function ChannelCard({
  channel,
  isFavorite,
  currentProgram,
  theme,
  isActive = false,
  onPlay,
  onToggleFavorite,
}: ChannelCardProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <div
      onClick={() => onPlay(channel)}
      className={`group relative rounded-2xl p-3.5 border transition-all duration-200 cursor-pointer flex items-center gap-3.5 ${
        isActive
          ? "border-[#E50914] bg-[#E50914]/15 shadow-[0_0_20px_rgba(229,9,20,0.25)]"
          : theme === "light"
          ? "bg-white border-neutral-200 hover:border-[#E50914] shadow-sm"
          : "bg-[#14141A] border-white/10 hover:border-[#E50914]/70 hover:bg-[#1B1B24]"
      }`}
    >
      <div className="w-14 h-14 rounded-xl bg-[#09090C] border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
        {channel.logoUrl && !logoError ? (
          <img
            src={channel.logoUrl}
            alt={channel.name}
            loading="lazy"
            onError={() => setLogoError(true)}
            className="w-full h-full object-contain p-1.5"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#E50914]">
            <Tv className="w-5 h-5" />
            <span className="text-[9px] font-extrabold text-white/80 mt-0.5">
              {channel.name.slice(0, 3).toUpperCase()}
            </span>
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h4
            className={`text-sm font-bold truncate ${
              theme === "light" ? "text-neutral-900" : "text-white"
            }`}
          >
            {channel.name}
          </h4>
          {channel.quality && (
            <span className="px-1.5 py-0.5 rounded bg-[#E50914]/20 text-[#E50914] text-[9px] font-bold uppercase shrink-0">
              {channel.quality}
            </span>
          )}
        </div>
        <p
          className={`text-xs truncate mt-0.5 ${
            theme === "light" ? "text-neutral-500" : "text-neutral-400"
          }`}
        >
          {currentProgram ? currentProgram.title : channel.category}
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite("channel", channel.id);
        }}
        className={`p-2 rounded-xl transition-colors shrink-0 ${
          isFavorite
            ? "bg-[#E50914] text-white"
            : theme === "light"
            ? "bg-neutral-100 text-neutral-500 hover:text-[#E50914]"
            : "bg-white/5 text-neutral-400 hover:bg-white/10 hover:text-white"
        }`}
        title={isFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
      >
        <Star className={`w-4 h-4 ${isFavorite ? "fill-white" : ""}`} />
      </button>
    </div>
  );
}
