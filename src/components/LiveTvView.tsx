"use client";

import React, { useMemo, useState } from "react";
import {
  Tv,
  Radio,
  Star,
  CalendarClock,
  Play,
  SlidersHorizontal,
  Search,
} from "lucide-react";
import type { Channel, EpgProgram, Favorite } from "@/types/media";
import { ChannelCard } from "./ContentCard";

interface LiveTvViewProps {
  channels: Channel[];
  epgPrograms: EpgProgram[];
  favorites: Favorite[];
  theme: "dark" | "light";
  onPlayChannel: (channel: Channel) => void;
  onToggleFavorite: (itemType: "channel", itemId: number) => void;
  onGoToAdmin: () => void;
}

const STANDARD_CATEGORIES = [
  "Todos",
  "Favoritos",
  "Entretenimiento",
  "Noticias",
  "Deportes",
  "Películas",
  "Música",
  "Internacionales",
];

function formatHour(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function LiveTvView({
  channels,
  epgPrograms,
  favorites,
  theme,
  onPlayChannel,
  onToggleFavorite,
  onGoToAdmin,
}: LiveTvViewProps) {
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [filterQuery, setFilterQuery] = useState("");
  const [focusedChannelId, setFocusedChannelId] = useState<number | null>(
    channels[0]?.id || null
  );

  const favChannelIds = useMemo(
    () =>
      new Set(
        favorites.filter((f) => f.itemType === "channel").map((f) => f.itemId)
      ),
    [favorites]
  );

  const categories = useMemo(() => {
    const custom = Array.from(new Set(channels.map((c) => c.category))).filter(
      (cat) => !STANDARD_CATEGORIES.includes(cat)
    );
    return [...STANDARD_CATEGORIES, ...custom];
  }, [channels]);

  const filteredChannels = useMemo(() => {
    return channels.filter((c) => {
      if (selectedCategory === "Favoritos" && !favChannelIds.has(c.id)) {
        return false;
      }
      if (
        selectedCategory !== "Todos" &&
        selectedCategory !== "Favoritos" &&
        c.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (
        filterQuery.trim() &&
        !c.name.toLowerCase().includes(filterQuery.toLowerCase()) &&
        !c.category.toLowerCase().includes(filterQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [channels, selectedCategory, favChannelIds, filterQuery]);

  const nowMs = Date.now();

  const getCurrentProgram = (epgId: string | null) => {
    if (!epgId) return undefined;
    return epgPrograms.find(
      (p) =>
        p.epgChannelId === epgId &&
        new Date(p.startTime).getTime() <= nowMs &&
        new Date(p.endTime).getTime() >= nowMs
    );
  };

  const focusedChannel =
    channels.find((c) => c.id === focusedChannelId) ||
    filteredChannels[0] ||
    null;

  const focusedEpgList = useMemo(() => {
    if (!focusedChannel?.epgChannelId) return [];
    return epgPrograms
      .filter((p) => p.epgChannelId === focusedChannel.epgChannelId)
      .sort(
        (a, b) =>
          new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      );
  }, [focusedChannel, epgPrograms]);

  if (channels.length === 0) {
    return (
      <div className="py-12 px-4 text-center">
        <div
          className={`max-w-lg mx-auto rounded-3xl p-8 border ${
            theme === "light"
              ? "bg-white border-neutral-200 shadow-sm"
              : "bg-[#121218] border-white/10"
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-[#E50914]/15 text-[#E50914] flex items-center justify-center mx-auto mb-4">
            <Tv className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold mb-2">
            Sin canales de TV en vivo configurados
          </h2>
          <p
            className={`text-sm mb-6 ${
              theme === "light" ? "text-neutral-600" : "text-neutral-400"
            }`}
          >
            SALT-PRO muestra únicamente canales y listas autorizadas. Importa una
            lista M3U/M3U8, un catálogo JSON o agrega canales manualmente desde
            Administración de Contenido.
          </p>
          <button
            type="button"
            onClick={onGoToAdmin}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white text-sm font-bold shadow-[0_0_20px_rgba(229,9,20,0.4)] transition-all"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Configurar fuentes de TV
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E50914] text-white text-[10px] font-bold uppercase tracking-wider">
              <Radio className="w-3 h-3 animate-pulse" />
              En Directo
            </span>
            <span className="text-xs opacity-60 font-medium">
              {channels.length} canales disponibles
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-[family-name:var(--font-outfit)] mt-1">
            TV en vivo
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filtrar canal o categoría..."
            className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm border outline-none transition-colors ${
              theme === "light"
                ? "bg-white border-neutral-300 focus:border-[#E50914]"
                : "bg-[#14141A] border-white/15 focus:border-[#E50914] text-white"
            }`}
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all inline-flex items-center gap-1.5 ${
                active
                  ? "bg-[#E50914] text-white shadow-[0_0_16px_rgba(229,9,20,0.4)]"
                  : theme === "light"
                  ? "bg-white border border-neutral-200 text-neutral-700 hover:border-[#E50914]"
                  : "bg-[#14141A] border border-white/10 text-neutral-300 hover:bg-white/10"
              }`}
            >
              {cat === "Favoritos" && <Star className="w-3.5 h-3.5" />}
              {cat}
            </button>
          );
        })}
      </div>

      {/* Main Split Grid: Channels + EPG Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Channels Grid */}
        <div className="lg:col-span-8">
          {filteredChannels.length === 0 ? (
            <div
              className={`rounded-2xl p-8 text-center border ${
                theme === "light"
                  ? "bg-white border-neutral-200"
                  : "bg-[#14141A] border-white/10"
              }`}
            >
              <p className="text-sm opacity-75">
                No hay canales que coincidan con el filtro seleccionado.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredChannels.map((ch) => (
                <div
                  key={ch.id}
                  onMouseEnter={() => setFocusedChannelId(ch.id)}
                >
                  <ChannelCard
                    channel={ch}
                    isFavorite={favChannelIds.has(ch.id)}
                    currentProgram={getCurrentProgram(ch.epgChannelId)}
                    theme={theme}
                    isActive={focusedChannel?.id === ch.id}
                    onPlay={(channel) => {
                      setFocusedChannelId(channel.id);
                      onPlayChannel(channel);
                    }}
                    onToggleFavorite={onToggleFavorite}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* EPG Program Guide Panel */}
        <div
          className={`lg:col-span-4 rounded-2xl border p-5 sticky top-20 ${
            theme === "light"
              ? "bg-white border-neutral-200 shadow-sm"
              : "bg-[#121218] border-white/10"
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/10">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#E50914]" />
              <h3 className="text-sm font-bold uppercase tracking-wider">
                Guía de Programación EPG
              </h3>
            </div>
          </div>

          {focusedChannel ? (
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <div className="text-base font-extrabold truncate">
                    {focusedChannel.name}
                  </div>
                  <div className="text-xs opacity-60">
                    {focusedChannel.category} • {focusedChannel.quality || "HD"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onPlayChannel(focusedChannel)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white text-xs font-bold shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  Ver ahora
                </button>
              </div>

              {focusedEpgList.length > 0 ? (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1 salt-scrollbar">
                  {focusedEpgList.map((prog) => {
                    const start = new Date(prog.startTime).getTime();
                    const end = new Date(prog.endTime).getTime();
                    const isLiveNow = start <= nowMs && end >= nowMs;
                    return (
                      <div
                        key={prog.id}
                        className={`p-3 rounded-xl border transition-colors ${
                          isLiveNow
                            ? "bg-[#E50914]/15 border-[#E50914]/60"
                            : theme === "light"
                            ? "bg-neutral-50 border-neutral-200"
                            : "bg-white/5 border-white/10"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="text-[#E50914]">
                            {formatHour(prog.startTime)} -{" "}
                            {formatHour(prog.endTime)}
                          </span>
                          {isLiveNow && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E50914] text-white text-[9px] uppercase">
                              Ahora
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold mt-1">
                          {prog.title}
                        </div>
                        {prog.description && (
                          <p className="text-[11px] opacity-70 mt-1 line-clamp-2">
                            {prog.description}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center rounded-xl border border-dashed border-white/15 px-4">
                  <p className="text-xs opacity-70">
                    Guía EPG no disponible para{" "}
                    <span className="font-semibold">{focusedChannel.name}</span>.
                  </p>
                  <p className="text-[11px] opacity-50 mt-1">
                    Puedes importar una guía XMLTV o JSON desde Configuración →
                    Administración de contenido.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs opacity-70 py-6 text-center">
              Selecciona un canal para consultar su programación.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
