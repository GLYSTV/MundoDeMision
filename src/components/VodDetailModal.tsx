"use client";

import React, { useMemo, useState } from "react";
import {
  Play,
  Star,
  X,
  Clock,
  Film,
  Tv,
  Languages,
  Subtitles,
  RotateCcw,
} from "lucide-react";
import type { Episode, VodItem, WatchHistoryItem } from "@/types/media";

interface VodDetailModalProps {
  item: VodItem;
  isFavorite: boolean;
  watchHistory: WatchHistoryItem[];
  theme: "dark" | "light";
  onClose: () => void;
  onPlayMovie: (item: VodItem, resumeSeconds?: number) => void;
  onPlayEpisode: (item: VodItem, episode: Episode, resumeSeconds?: number) => void;
  onToggleFavorite: (itemType: "vod", itemId: number) => void;
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return "";
  const mins = Math.floor(sec / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m} min`;
}

function formatTimestamp(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function VodDetailModal({
  item,
  isFavorite,
  watchHistory,
  theme,
  onClose,
  onPlayMovie,
  onPlayEpisode,
  onToggleFavorite,
}: VodDetailModalProps) {
  const seasons = useMemo(() => {
    const nums = Array.from(
      new Set((item.episodes || []).map((e) => e.seasonNumber))
    ).sort((a, b) => a - b);
    return nums.length > 0 ? nums : [1];
  }, [item.episodes]);

  const [selectedSeason, setSelectedSeason] = useState<number>(seasons[0]);

  const seasonEpisodes = useMemo(() => {
    return (item.episodes || [])
      .filter((e) => e.seasonNumber === selectedSeason)
      .sort((a, b) => a.episodeNumber - b.episodeNumber);
  }, [item.episodes, selectedSeason]);

  const movieHistory = useMemo(() => {
    if (item.type !== "movie") return undefined;
    return watchHistory.find(
      (h) => h.itemType === "vod" && h.itemId === item.id
    );
  }, [item, watchHistory]);

  const latestSeriesHistory = useMemo(() => {
    if (item.type !== "series") return undefined;
    return watchHistory.find(
      (h) => h.itemType === "episode" && h.vodId === item.id
    );
  }, [item, watchHistory]);

  const resumeEpisode = useMemo(() => {
    if (!latestSeriesHistory) return item.episodes?.[0];
    return (
      item.episodes?.find((e) => e.id === latestSeriesHistory.itemId) ||
      item.episodes?.[0]
    );
  }, [item.episodes, latestSeriesHistory]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-4xl min-h-screen sm:min-h-0 sm:max-h-[90vh] sm:rounded-3xl overflow-y-auto salt-scrollbar border shadow-2xl ${
          theme === "light"
            ? "bg-white text-neutral-900 border-neutral-200"
            : "bg-[#0D0D12] text-white border-white/15"
        }`}
      >
        {/* Backdrop Banner */}
        <div className="relative h-64 sm:h-80 w-full bg-black overflow-hidden">
          {item.backdropUrl || item.posterUrl ? (
            <img
              src={item.backdropUrl || item.posterUrl || ""}
              alt={item.title}
              className="w-full h-full object-cover opacity-75"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#2B0609] via-[#0B0B0F] to-[#060608] flex items-center justify-center">
              {item.type === "series" ? (
                <Tv className="w-16 h-16 text-[#E50914]/50" />
              ) : (
                <Film className="w-16 h-16 text-[#E50914]/50" />
              )}
            </div>
          )}

          <div
            className={`absolute inset-0 bg-gradient-to-t ${
              theme === "light"
                ? "from-white via-black/40 to-black/30"
                : "from-[#0D0D12] via-[#0D0D12]/40 to-black/40"
            }`}
          />

          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-black/70 hover:bg-[#E50914] text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Details */}
        <div className="px-5 sm:px-8 pb-8 -mt-16 relative z-10">
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            {item.posterUrl && (
              <img
                src={item.posterUrl}
                alt={item.title}
                className="w-28 sm:w-36 aspect-[2/3] object-cover rounded-2xl border-2 border-white/15 shadow-2xl hidden sm:block shrink-0"
              />
            )}

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#E50914] text-white text-[11px] font-bold uppercase tracking-wider">
                  {item.type === "series" ? "Serie" : "Película"}
                </span>
                {item.quality && (
                  <span className="px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[11px] font-bold">
                    {item.quality}
                  </span>
                )}
                {item.year && (
                  <span className="text-xs font-semibold opacity-75">
                    {item.year}
                  </span>
                )}
                {item.genre && (
                  <span className="text-xs font-semibold opacity-75">
                    • {item.genre}
                  </span>
                )}
                {item.durationSeconds > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs opacity-75">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDuration(item.durationSeconds)}
                  </span>
                )}
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold font-[family-name:var(--font-outfit)] tracking-tight">
                {item.title}
              </h2>

              <p
                className={`mt-3 text-sm leading-relaxed ${
                  theme === "light" ? "text-neutral-600" : "text-neutral-300"
                }`}
              >
                {item.synopsis ||
                  "Sinopsis no especificada en la fuente configurada."}
              </p>

              {/* Audio & Subtitle Metadata */}
              {((item.audioTracks && item.audioTracks.length > 0) ||
                (item.subtitleTracks && item.subtitleTracks.length > 0)) && (
                <div className="flex flex-wrap gap-3 mt-4 text-xs">
                  {item.audioTracks && item.audioTracks.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                      <Languages className="w-3.5 h-3.5 text-[#E50914]" />
                      <span>
                        Audio:{" "}
                        {item.audioTracks.map((a) => a.label).join(", ")}
                      </span>
                    </div>
                  )}
                  {item.subtitleTracks && item.subtitleTracks.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                      <Subtitles className="w-3.5 h-3.5 text-[#E50914]" />
                      <span>
                        Subtítulos:{" "}
                        {item.subtitleTracks.map((s) => s.label).join(", ")}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Primary Actions */}
              <div className="flex flex-wrap items-center gap-3 mt-6">
                {item.type === "movie" ? (
                  <>
                    {movieHistory && movieHistory.positionSeconds > 10 ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onPlayMovie(item, movieHistory.positionSeconds)
                          }
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white font-bold text-sm shadow-[0_0_25px_rgba(229,9,20,0.45)] transition-all"
                        >
                          <Play className="w-4 h-4 fill-white" />
                          Continuar viendo (
                          {formatTimestamp(movieHistory.positionSeconds)})
                        </button>
                        <button
                          type="button"
                          onClick={() => onPlayMovie(item, 0)}
                          className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold transition-colors"
                        >
                          <RotateCcw className="w-4 h-4" />
                          Desde el inicio
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onPlayMovie(item, 0)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white font-bold text-sm shadow-[0_0_25px_rgba(229,9,20,0.45)] transition-all"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        Reproducir ahora
                      </button>
                    )}
                  </>
                ) : (
                  resumeEpisode && (
                    <button
                      type="button"
                      onClick={() =>
                        onPlayEpisode(
                          item,
                          resumeEpisode,
                          latestSeriesHistory?.itemId === resumeEpisode.id
                            ? latestSeriesHistory.positionSeconds
                            : 0
                        )
                      }
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white font-bold text-sm shadow-[0_0_25px_rgba(229,9,20,0.45)] transition-all"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      {latestSeriesHistory
                        ? `Continuar T${resumeEpisode.seasonNumber}:E${resumeEpisode.episodeNumber}`
                        : `Reproducir T${resumeEpisode.seasonNumber}:E${resumeEpisode.episodeNumber}`}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => onToggleFavorite("vod", item.id)}
                  className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                    isFavorite
                      ? "bg-[#E50914]/15 border-[#E50914] text-[#E50914]"
                      : theme === "light"
                      ? "border-neutral-300 hover:bg-neutral-100 text-neutral-800"
                      : "border-white/15 bg-white/5 hover:bg-white/10 text-white"
                  }`}
                >
                  <Star
                    className={`w-4 h-4 ${isFavorite ? "fill-[#E50914]" : ""}`}
                  />
                  {isFavorite ? "En Favoritos" : "Agregar a Favoritos"}
                </button>
              </div>
            </div>
          </div>

          {/* Seasons & Episodes Section */}
          {item.type === "series" && (
            <div className="mt-8 pt-6 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="text-lg font-bold">Temporadas y Episodios</h3>
                <div className="flex flex-wrap gap-2">
                  {seasons.map((sNum) => (
                    <button
                      key={sNum}
                      type="button"
                      onClick={() => setSelectedSeason(sNum)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                        selectedSeason === sNum
                          ? "bg-[#E50914] text-white"
                          : theme === "light"
                          ? "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                          : "bg-white/10 text-neutral-300 hover:bg-white/15"
                      }`}
                    >
                      Temporada {sNum}
                    </button>
                  ))}
                </div>
              </div>

              {seasonEpisodes.length === 0 ? (
                <p className="text-sm text-neutral-400 py-6 text-center rounded-2xl border border-dashed border-white/10">
                  No hay episodios configurados para esta temporada.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {seasonEpisodes.map((ep) => {
                    const epHist = watchHistory.find(
                      (h) => h.itemType === "episode" && h.itemId === ep.id
                    );
                    return (
                      <div
                        key={ep.id}
                        onClick={() =>
                          onPlayEpisode(item, ep, epHist?.positionSeconds || 0)
                        }
                        className={`group flex items-center gap-4 p-3 rounded-2xl border cursor-pointer transition-all ${
                          theme === "light"
                            ? "bg-neutral-50 border-neutral-200 hover:border-[#E50914]"
                            : "bg-white/5 border-white/10 hover:border-[#E50914] hover:bg-white/10"
                        }`}
                      >
                        <div className="relative w-28 sm:w-36 aspect-video rounded-xl overflow-hidden bg-black shrink-0 flex items-center justify-center">
                          {ep.thumbnailUrl || item.posterUrl ? (
                            <img
                              src={ep.thumbnailUrl || item.posterUrl || ""}
                              alt={ep.title}
                              className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <Tv className="w-6 h-6 text-[#E50914]" />
                          )}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10">
                            <div className="w-8 h-8 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow">
                              <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                            </div>
                          </div>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#E50914]">
                              E{String(ep.episodeNumber).padStart(2, "0")}
                            </span>
                            <h4 className="text-sm font-bold truncate">
                              {ep.title}
                            </h4>
                          </div>
                          {ep.synopsis && (
                            <p className="text-xs opacity-70 line-clamp-2 mt-1">
                              {ep.synopsis}
                            </p>
                          )}
                          <div className="flex items-center gap-3 mt-1.5 text-[11px] opacity-60">
                            {ep.durationSeconds > 0 && (
                              <span>{formatDuration(ep.durationSeconds)}</span>
                            )}
                            {epHist && epHist.positionSeconds > 5 && (
                              <span className="text-[#E50914] font-semibold">
                                Reanudar en{" "}
                                {formatTimestamp(epHist.positionSeconds)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
