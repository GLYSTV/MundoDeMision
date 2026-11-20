"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Home,
  Tv,
  Film,
  Clapperboard,
  Trophy,
  Baby,
  Star,
  Search,
  Settings,
  Play,
  Sun,
  Moon,
  AlertCircle,
  RefreshCw,
  SlidersHorizontal,
  ChevronRight,
  Trash2,
  Menu,
  X,
} from "lucide-react";
import type {
  Channel,
  EpgProgram,
  Episode,
  Favorite,
  MediaSource,
  NavSection,
  PlayerItem,
  UserSettings,
  VodItem,
  WatchHistoryItem,
} from "@/types/media";
import { SaltLogo, SplashScreen } from "./SaltLogo";
import { VodCard, ChannelCard } from "./ContentCard";
import { VodDetailModal } from "./VodDetailModal";
import { VideoPlayerModal } from "./VideoPlayerModal";
import { LiveTvView } from "./LiveTvView";
import { SettingsAndAdminView } from "./SettingsAndAdminView";

const DEFAULT_SETTINGS: UserSettings = {
  id: 1,
  theme: "dark",
  defaultQuality: "auto",
  autoPlayNext: true,
  showSplash: true,
  compactMode: false,
  controlsTimeoutSec: 4,
  preferredAudioLang: "es",
  preferredSubLang: "es",
};

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "home", label: "Inicio", icon: Home },
  { id: "live", label: "TV en vivo", icon: Tv },
  { id: "movies", label: "Películas", icon: Film },
  { id: "series", label: "Series", icon: Clapperboard },
  { id: "sports", label: "Deportes", icon: Trophy },
  { id: "kids", label: "Infantil", icon: Baby },
  { id: "favorites", label: "Favoritos", icon: Star },
  { id: "search", label: "Buscar", icon: Search },
  { id: "settings", label: "Configuración", icon: Settings },
];

export function SaltProApp() {
  const [section, setSection] = useState<NavSection>("home");
  const [settingsTab, setSettingsTab] = useState<"personalization" | "admin">(
    "personalization"
  );
  const [showSplash, setShowSplash] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Backend Data
  const [sources, setSources] = useState<MediaSource[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [vodItems, setVodItems] = useState<VodItem[]>([]);
  const [epgPrograms, setEpgPrograms] = useState<EpgProgram[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchHistoryItem[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);

  // Interactive State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("Todos");
  const [selectedVod, setSelectedVod] = useState<VodItem | null>(null);
  const [playerItem, setPlayerItem] = useState<PlayerItem | null>(null);

  const fetchCatalog = useCallback(async () => {
    try {
      setLoadError(null);
      const res = await fetch("/api/catalog", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("No se pudo conectar con el servidor de SALT-PRO");
      }
      const data = await res.json();
      setSources(data.sources || []);
      setChannels(data.channels || []);
      setVodItems(data.vodItems || []);
      setEpgPrograms(data.epgPrograms || []);
      setFavorites(data.favorites || []);
      setWatchHistory(data.watchHistory || []);
      if (data.settings) {
        setSettings(data.settings);
        if (data.settings.showSplash === false) {
          setShowSplash(false);
        }
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Error de conexión al cargar el catálogo"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const theme = settings.theme;

  const favVodIds = useMemo(
    () =>
      new Set(
        favorites.filter((f) => f.itemType === "vod").map((f) => f.itemId)
      ),
    [favorites]
  );

  const favChannelIds = useMemo(
    () =>
      new Set(
        favorites.filter((f) => f.itemType === "channel").map((f) => f.itemId)
      ),
    [favorites]
  );

  const historyByVod = useMemo(() => {
    const map = new Map<number, WatchHistoryItem>();
    for (const h of watchHistory) {
      if (h.itemType === "vod") {
        map.set(h.itemId, h);
      } else if (h.itemType === "episode" && h.vodId && !map.has(h.vodId)) {
        map.set(h.vodId, h);
      }
    }
    return map;
  }, [watchHistory]);

  const handleToggleFavorite = async (
    itemType: "channel" | "vod",
    itemId: number
  ) => {
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemType, itemId }),
    });
    if (res.ok) {
      await fetchCatalog();
    }
  };

  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
    }
  };

  const handleSaveProgress = useCallback(
    async (payload: {
      itemType: "channel" | "vod" | "episode";
      itemId: number;
      vodId?: number;
      title: string;
      subtitle?: string | null;
      posterUrl?: string | null;
      streamUrl: string;
      positionSeconds: number;
      durationSeconds: number;
    }) => {
      await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      fetchCatalog();
    },
    [fetchCatalog]
  );

  const handlePlayChannel = (channel: Channel) => {
    fetch("/api/channels", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: channel.id, action: "view" }),
    }).catch(() => {});

    setPlayerItem({
      itemType: "channel",
      itemId: channel.id,
      title: channel.name,
      subtitle: `${channel.category} • ${channel.quality || "HD"}`,
      posterUrl: channel.logoUrl,
      streamUrl: channel.streamUrl,
      isLive: true,
      epgChannelId: channel.epgChannelId,
      channelObj: channel,
    });
  };

  const handlePlayMovie = (item: VodItem, resumeSeconds = 0) => {
    if (!item.streamUrl) return;
    fetch("/api/vod", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, action: "view" }),
    }).catch(() => {});

    setSelectedVod(null);
    setPlayerItem({
      itemType: "vod",
      itemId: item.id,
      vodId: item.id,
      title: item.title,
      subtitle: [item.year, item.genre, item.quality]
        .filter(Boolean)
        .join(" • "),
      posterUrl: item.posterUrl || item.backdropUrl,
      streamUrl: item.streamUrl,
      isLive: false,
      startPositionSeconds: resumeSeconds,
      durationSeconds: item.durationSeconds,
      audioTracks: item.audioTracks,
      subtitleTracks: item.subtitleTracks,
    });
  };

  const handlePlayEpisode = (
    series: VodItem,
    ep: Episode,
    resumeSeconds = 0
  ) => {
    fetch("/api/vod", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: series.id, action: "view" }),
    }).catch(() => {});

    setSelectedVod(null);
    setPlayerItem({
      itemType: "episode",
      itemId: ep.id,
      vodId: series.id,
      title: series.title,
      subtitle: `T${ep.seasonNumber}:E${ep.episodeNumber} — ${ep.title}`,
      posterUrl: ep.thumbnailUrl || series.posterUrl || series.backdropUrl,
      streamUrl: ep.streamUrl,
      isLive: false,
      startPositionSeconds: resumeSeconds,
      durationSeconds: ep.durationSeconds,
      audioTracks: series.audioTracks,
      subtitleTracks: series.subtitleTracks,
      episodeList: series.episodes,
      currentEpisodeId: ep.id,
    });
  };

  const handleResumeHistory = (h: WatchHistoryItem) => {
    if (h.itemType === "channel") {
      const ch = channels.find((c) => c.id === h.itemId);
      if (ch) {
        handlePlayChannel(ch);
        return;
      }
    }
    setPlayerItem({
      itemType: h.itemType,
      itemId: h.itemId,
      vodId: h.vodId || undefined,
      title: h.title,
      subtitle: h.subtitle,
      posterUrl: h.posterUrl,
      streamUrl: h.streamUrl,
      isLive: h.itemType === "channel",
      startPositionSeconds: h.positionSeconds,
      durationSeconds: h.durationSeconds,
    });
  };

  const openAdminPanel = () => {
    setSettingsTab("admin");
    setSection("settings");
  };

  // Derived Collections for Home & Sections
  const featuredVod = useMemo(() => {
    return vodItems.find((v) => v.isFeatured) || vodItems[0] || null;
  }, [vodItems]);

  const recentVod = useMemo(() => {
    return [...vodItems]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 12);
  }, [vodItems]);

  const mostViewedVod = useMemo(() => {
    return [...vodItems]
      .sort((a, b) => b.viewCount - a.viewCount)
      .slice(0, 12);
  }, [vodItems]);

  const recommendedVod = useMemo(() => {
    const favGenres = new Set(
      vodItems
        .filter((v) => favVodIds.has(v.id) && v.genre)
        .map((v) => v.genre!.toLowerCase())
    );
    const matches = vodItems.filter(
      (v) =>
        !favVodIds.has(v.id) &&
        v.genre &&
        favGenres.has(v.genre.toLowerCase())
    );
    return (matches.length > 0 ? matches : vodItems).slice(0, 12);
  }, [vodItems, favVodIds]);

  const favoriteVods = useMemo(
    () => vodItems.filter((v) => favVodIds.has(v.id)),
    [vodItems, favVodIds]
  );

  const favoriteChannels = useMemo(
    () => channels.filter((c) => favChannelIds.has(c.id)),
    [channels, favChannelIds]
  );

  // Section-filtered VODs
  const sectionVodItems = useMemo(() => {
    if (section === "movies") {
      return vodItems.filter(
        (v) => v.type === "movie" && v.section === "movies"
      );
    }
    if (section === "series") {
      return vodItems.filter(
        (v) => v.type === "series" && v.section === "series"
      );
    }
    if (section === "sports") {
      return vodItems.filter((v) => v.section === "sports");
    }
    if (section === "kids") {
      return vodItems.filter((v) => v.section === "kids");
    }
    return vodItems;
  }, [vodItems, section]);

  const sectionChannels = useMemo(() => {
    if (section === "sports") {
      return channels.filter((c) =>
        c.category.toLowerCase().includes("deport")
      );
    }
    if (section === "kids") {
      return channels.filter((c) =>
        c.category.toLowerCase().includes("infant")
      );
    }
    return [];
  }, [channels, section]);

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    for (const v of sectionVodItems) {
      if (v.genre) set.add(v.genre);
    }
    return ["Todos", ...Array.from(set)];
  }, [sectionVodItems]);

  const filteredSectionVod = useMemo(() => {
    if (selectedGenre === "Todos") return sectionVodItems;
    return sectionVodItems.filter((v) => v.genre === selectedGenre);
  }, [sectionVodItems, selectedGenre]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { channels: [], vod: [] };
    return {
      channels: channels.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
      ),
      vod: vodItems.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          (v.genre && v.genre.toLowerCase().includes(q)) ||
          (v.synopsis && v.synopsis.toLowerCase().includes(q))
      ),
    };
  }, [searchQuery, channels, vodItems]);

  const nextEpisodeHandler = useMemo(() => {
    if (
      !playerItem ||
      playerItem.itemType !== "episode" ||
      !playerItem.episodeList ||
      !playerItem.currentEpisodeId
    ) {
      return undefined;
    }
    const list = playerItem.episodeList;
    const idx = list.findIndex((e) => e.id === playerItem.currentEpisodeId);
    if (idx === -1 || idx + 1 >= list.length) return undefined;
    const nextEp = list[idx + 1];
    const parentSeries = vodItems.find((v) => v.id === playerItem.vodId);
    if (!parentSeries) return undefined;
    return () => handlePlayEpisode(parentSeries, nextEp, 0);
  }, [playerItem, vodItems]);

  const rootBg =
    theme === "light"
      ? "bg-[#F5F5F7] text-neutral-900"
      : "bg-[#060608] text-white";

  const surfaceCls =
    theme === "light"
      ? "bg-white border-neutral-200"
      : "bg-[#0D0D12] border-white/10";

  const gridColsCls = settings.compactMode
    ? "grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7"
    : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

  const hasAnyContent = channels.length > 0 || vodItems.length > 0;

  return (
    <div className={`min-h-screen flex flex-col md:flex-row transition-colors duration-300 ${rootBg}`}>
      {/* Animated Splash Screen */}
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}

      {/* Desktop / Tablet Sidebar Rail */}
      <aside
        className={`hidden md:flex flex-col w-64 shrink-0 border-r sticky top-0 h-screen z-30 ${surfaceCls}`}
      >
        <div className="p-5 border-b border-white/10">
          <SaltLogo size="md" theme={theme} showTagline />
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto salt-scrollbar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSelectedGenre("Todos");
                  if (item.id === "settings") setSettingsTab("personalization");
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                  active
                    ? "bg-[#E50914] text-white shadow-[0_0_20px_rgba(229,9,20,0.35)]"
                    : theme === "light"
                    ? "text-neutral-700 hover:bg-neutral-100"
                    : "text-neutral-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={openAdminPanel}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/5 hover:bg-[#E50914]/15 border border-white/10 hover:border-[#E50914]/50 text-xs font-bold transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#E50914]" />
            Administrar Fuentes
          </button>
          <button
            type="button"
            onClick={() =>
              handleUpdateSettings({
                theme: theme === "dark" ? "light" : "dark",
              })
            }
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold opacity-75 hover:opacity-100"
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-4 h-4 text-[#E50914]" />
                Cambiar a Tema Claro
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#E50914]" />
                Cambiar a Tema Oscuro
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col pb-24 md:pb-8">
        {/* Top Mobile / Tablet Header */}
        <header
          className={`sticky top-0 z-20 backdrop-blur-xl border-b px-4 sm:px-6 py-3 flex items-center justify-between gap-3 ${
            theme === "light"
              ? "bg-white/85 border-neutral-200"
              : "bg-[#060608]/85 border-white/10"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <SaltLogo size="sm" theme={theme} />
            </div>
            <div className="hidden md:flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-60">
              <span>{NAV_ITEMS.find((n) => n.id === section)?.label}</span>
            </div>
          </div>

          {/* Integrated Quick Search */}
          <div className="flex-1 max-w-md hidden sm:block">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value.trim() && section !== "search") {
                    setSection("search");
                  }
                }}
                placeholder="Buscar canales, películas, series..."
                className={`w-full pl-10 pr-4 py-2 rounded-xl text-xs sm:text-sm border outline-none transition-colors ${
                  theme === "light"
                    ? "bg-neutral-100 border-neutral-200 focus:border-[#E50914]"
                    : "bg-[#121218] border-white/10 focus:border-[#E50914] text-white"
                }`}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSection("search")}
              className="sm:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10"
              aria-label="Buscar"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({
                  theme: theme === "dark" ? "light" : "dark",
                })
              }
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10"
              title="Alternar tema"
            >
              {theme === "dark" ? (
                <Sun className="w-5 h-5 text-[#E50914]" />
              ) : (
                <Moon className="w-5 h-5 text-[#E50914]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-xl bg-[#E50914] text-white"
              aria-label="Menú de secciones"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Quick Categories Strip (All 9 Sections Accessible in 1 Tap) */}
        <div
          className={`md:hidden border-b px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
            theme === "light"
              ? "bg-white border-neutral-200"
              : "bg-[#0B0B0E] border-white/10"
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={`strip-${item.id}`}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSelectedGenre("Todos");
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#E50914] text-white"
                    : theme === "light"
                    ? "bg-neutral-100 text-neutral-700"
                    : "bg-white/5 text-neutral-300"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Mobile Full Sections Sheet */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-x-0 top-14 bottom-16 z-40 bg-black/95 backdrop-blur-xl p-4 overflow-y-auto">
            <div className="grid grid-cols-2 gap-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={`mob-menu-${item.id}`}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-3 p-4 rounded-2xl border text-left font-bold text-sm ${
                      active
                        ? "bg-[#E50914] border-[#E50914] text-white"
                        : "bg-[#14141A] border-white/10 text-white"
                    }`}
                  >
                    <Icon className="w-5 h-5 text-white" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] w-full mx-auto">
          {/* Connection Error Banner */}
          {loadError && (
            <div className="mb-6 p-4 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm font-medium text-[#ff4d58]">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={fetchCatalog}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E50914] text-white text-xs font-bold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reintentar
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-64 sm:h-80 rounded-3xl bg-white/5" />
              <div className="h-6 w-48 rounded bg-white/10" />
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="aspect-[2/3] rounded-2xl bg-white/5" />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* ==================== 1. INICIO ==================== */}
              {section === "home" && (
                <div className="space-y-8">
                  {/* Hero Banner */}
                  {featuredVod ? (
                    <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-[#0D0D12] min-h-[300px] sm:min-h-[390px] flex items-end shadow-2xl">
                      {(featuredVod.backdropUrl || featuredVod.posterUrl) && (
                        <img
                          src={
                            featuredVod.backdropUrl ||
                            featuredVod.posterUrl ||
                            ""
                          }
                          alt={featuredVod.title}
                          className="absolute inset-0 w-full h-full object-cover opacity-65"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/60 to-transparent" />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#060608]/95 via-[#060608]/50 to-transparent" />

                      <div className="relative z-10 p-6 sm:p-10 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <span className="px-3 py-1 rounded-full bg-[#E50914] text-white text-[10px] font-extrabold uppercase tracking-widest">
                            Destacado
                          </span>
                          {featuredVod.quality && (
                            <span className="px-2.5 py-1 rounded-full bg-white/15 text-white text-[10px] font-bold">
                              {featuredVod.quality}
                            </span>
                          )}
                          {featuredVod.year && (
                            <span className="text-xs font-semibold text-neutral-300">
                              {featuredVod.year}
                            </span>
                          )}
                        </div>
                        <h1 className="text-3xl sm:text-5xl font-extrabold font-[family-name:var(--font-outfit)] text-white tracking-tight">
                          {featuredVod.title}
                        </h1>
                        {featuredVod.synopsis && (
                          <p className="mt-3 text-sm sm:text-base text-neutral-300 line-clamp-3">
                            {featuredVod.synopsis}
                          </p>
                        )}
                        <div className="mt-6 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedVod(featuredVod)}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white text-sm font-bold shadow-[0_0_25px_rgba(229,9,20,0.5)] transition-all"
                          >
                            <Play className="w-4 h-4 fill-white" />
                            Ver ahora
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleToggleFavorite("vod", featuredVod.id)
                            }
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold backdrop-blur-md"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                favVodIds.has(featuredVod.id)
                                  ? "fill-[#E50914] text-[#E50914]"
                                  : ""
                              }`}
                            />
                            Favoritos
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Honest Hero Banner when no content is configured yet */
                    <div className="relative rounded-3xl overflow-hidden border border-[#E50914]/30 bg-gradient-to-br from-[#1B0508] via-[#0B0B10] to-[#060608] p-6 sm:p-10 text-white shadow-2xl">
                      <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E50914] text-[10px] font-extrabold uppercase tracking-widest mb-4">
                          Plataforma SALT-PRO Lista
                        </span>
                        <h1 className="text-2xl sm:text-4xl font-extrabold font-[family-name:var(--font-outfit)] tracking-tight">
                          Tu centro multimedia en rojo, negro y blanco
                        </h1>
                        <p className="mt-3 text-sm sm:text-base text-neutral-300 leading-relaxed">
                          SALT-PRO no inventa canales ni películas. Para comenzar,
                          conecta tus listas M3U/M3U8, catálogos JSON, guías EPG
                          o agrega contenido autorizado desde el Panel de
                          Administración.
                        </p>
                        <div className="mt-6 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={openAdminPanel}
                            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white text-sm font-bold shadow-[0_0_25px_rgba(229,9,20,0.45)] transition-all"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                            Configurar fuentes y contenido
                          </button>
                          <button
                            type="button"
                            onClick={() => setSection("live")}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold"
                          >
                            <Tv className="w-4 h-4" />
                            Ir a TV en vivo
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Organized Categories Quick Bar */}
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold mb-3">
                      Categorías organizadas
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      {[
                        {
                          id: "live",
                          label: "TV en vivo",
                          count: channels.length,
                          icon: Tv,
                        },
                        {
                          id: "movies",
                          label: "Películas",
                          count: vodItems.filter(
                            (v) => v.type === "movie" && v.section === "movies"
                          ).length,
                          icon: Film,
                        },
                        {
                          id: "series",
                          label: "Series",
                          count: vodItems.filter(
                            (v) => v.type === "series" && v.section === "series"
                          ).length,
                          icon: Clapperboard,
                        },
                        {
                          id: "sports",
                          label: "Deportes",
                          count:
                            vodItems.filter((v) => v.section === "sports")
                              .length +
                            channels.filter((c) =>
                              c.category.toLowerCase().includes("deport")
                            ).length,
                          icon: Trophy,
                        },
                        {
                          id: "kids",
                          label: "Infantil",
                          count:
                            vodItems.filter((v) => v.section === "kids")
                              .length +
                            channels.filter((c) =>
                              c.category.toLowerCase().includes("infant")
                            ).length,
                          icon: Baby,
                        },
                        {
                          id: "favorites",
                          label: "Favoritos",
                          count: favorites.length,
                          icon: Star,
                        },
                      ].map((cat) => {
                        const Icon = cat.icon;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSection(cat.id as NavSection)}
                            className={`p-4 rounded-2xl border text-left transition-all hover:border-[#E50914] group ${surfaceCls}`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <Icon className="w-5 h-5 text-[#E50914]" />
                              <ChevronRight className="w-4 h-4 opacity-40 group-hover:translate-x-0.5 transition-transform" />
                            </div>
                            <div className="text-sm font-bold">{cat.label}</div>
                            <div className="text-[11px] opacity-60">
                              {cat.count} disponibles
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Continuar viendo */}
                  {watchHistory.length > 0 && (
                    <section>
                      <h2 className="text-lg font-extrabold mb-3">
                        Continuar viendo
                      </h2>
                      <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                        {watchHistory.map((h) => {
                          const pct =
                            h.durationSeconds > 0
                              ? Math.min(
                                  100,
                                  Math.round(
                                    (h.positionSeconds / h.durationSeconds) *
                                      100
                                  )
                                )
                              : 0;
                          return (
                            <div
                              key={h.id}
                              onClick={() => handleResumeHistory(h)}
                              className={`w-64 shrink-0 rounded-2xl overflow-hidden border cursor-pointer group hover:border-[#E50914] transition-all ${surfaceCls}`}
                            >
                              <div className="relative h-36 bg-black flex items-center justify-center">
                                {h.posterUrl ? (
                                  <img
                                    src={h.posterUrl}
                                    alt={h.title}
                                    className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <Play className="w-8 h-8 text-[#E50914]" />
                                )}
                                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                  <div className="w-11 h-11 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-lg">
                                    <Play className="w-5 h-5 fill-white ml-0.5" />
                                  </div>
                                </div>
                                {pct > 0 && (
                                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                                    <div
                                      className="h-full bg-[#E50914]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                )}
                              </div>
                              <div className="p-3">
                                <div className="text-xs font-bold truncate">
                                  {h.title}
                                </div>
                                <div className="text-[11px] opacity-60 truncate mt-0.5">
                                  {h.subtitle || "Reanudar reproducción"}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Últimos agregados */}
                  {recentVod.length > 0 && (
                    <section>
                      <h2 className="text-lg font-extrabold mb-3">
                        Últimos agregados
                      </h2>
                      <div className={`grid ${gridColsCls} gap-4`}>
                        {recentVod.map((item) => (
                          <VodCard
                            key={`recent-${item.id}`}
                            item={item}
                            isFavorite={favVodIds.has(item.id)}
                            historyEntry={historyByVod.get(item.id)}
                            theme={theme}
                            compact={settings.compactMode}
                            onSelect={setSelectedVod}
                            onToggleFavorite={handleToggleFavorite}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Más vistos */}
                  {mostViewedVod.length > 0 && (
                    <section>
                      <h2 className="text-lg font-extrabold mb-3">
                        Más vistos
                      </h2>
                      <div className={`grid ${gridColsCls} gap-4`}>
                        {mostViewedVod.map((item) => (
                          <VodCard
                            key={`popular-${item.id}`}
                            item={item}
                            isFavorite={favVodIds.has(item.id)}
                            historyEntry={historyByVod.get(item.id)}
                            theme={theme}
                            compact={settings.compactMode}
                            onSelect={setSelectedVod}
                            onToggleFavorite={handleToggleFavorite}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Recomendados */}
                  {recommendedVod.length > 0 && (
                    <section>
                      <h2 className="text-lg font-extrabold mb-3">
                        Recomendados para ti
                      </h2>
                      <div className={`grid ${gridColsCls} gap-4`}>
                        {recommendedVod.map((item) => (
                          <VodCard
                            key={`rec-${item.id}`}
                            item={item}
                            isFavorite={favVodIds.has(item.id)}
                            historyEntry={historyByVod.get(item.id)}
                            theme={theme}
                            compact={settings.compactMode}
                            onSelect={setSelectedVod}
                            onToggleFavorite={handleToggleFavorite}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Favoritos Carousel on Home */}
                  {(favoriteVods.length > 0 || favoriteChannels.length > 0) && (
                    <section>
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-lg font-extrabold">
                          Tus Favoritos
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSection("favorites")}
                          className="text-xs font-bold text-[#E50914] hover:underline"
                        >
                          Ver todos
                        </button>
                      </div>
                      {favoriteChannels.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                          {favoriteChannels.slice(0, 6).map((ch) => (
                            <ChannelCard
                              key={`home-fav-ch-${ch.id}`}
                              channel={ch}
                              isFavorite
                              theme={theme}
                              onPlay={handlePlayChannel}
                              onToggleFavorite={handleToggleFavorite}
                            />
                          ))}
                        </div>
                      )}
                      {favoriteVods.length > 0 && (
                        <div className={`grid ${gridColsCls} gap-4`}>
                          {favoriteVods.slice(0, 6).map((item) => (
                            <VodCard
                              key={`home-fav-vod-${item.id}`}
                              item={item}
                              isFavorite
                              historyEntry={historyByVod.get(item.id)}
                              theme={theme}
                              compact={settings.compactMode}
                              onSelect={setSelectedVod}
                              onToggleFavorite={handleToggleFavorite}
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  {/* Quick Live TV Row on Home if channels configured */}
                  {channels.length > 0 && (
                    <section>
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-lg font-extrabold">
                          Canales en vivo destacados
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSection("live")}
                          className="text-xs font-bold text-[#E50914] hover:underline"
                        >
                          Abrir TV en vivo
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {channels.slice(0, 6).map((ch) => (
                          <ChannelCard
                            key={`home-ch-${ch.id}`}
                            channel={ch}
                            isFavorite={favChannelIds.has(ch.id)}
                            theme={theme}
                            onPlay={handlePlayChannel}
                            onToggleFavorite={handleToggleFavorite}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {!hasAnyContent && (
                    <div
                      className={`rounded-2xl p-8 text-center border border-dashed ${
                        theme === "light"
                          ? "border-neutral-300"
                          : "border-white/15"
                      }`}
                    >
                      <p className="text-sm opacity-75">
                        Aún no hay canales, películas ni series configurados en
                        tu biblioteca.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* ==================== 2. TV EN VIVO ==================== */}
              {section === "live" && (
                <LiveTvView
                  channels={channels}
                  epgPrograms={epgPrograms}
                  favorites={favorites}
                  theme={theme}
                  onPlayChannel={handlePlayChannel}
                  onToggleFavorite={handleToggleFavorite}
                  onGoToAdmin={openAdminPanel}
                />
              )}

              {/* ========== 3, 4, 5, 6. PELÍCULAS / SERIES / DEPORTES / INFANTIL ========== */}
              {(section === "movies" ||
                section === "series" ||
                section === "sports" ||
                section === "kids") && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-extrabold font-[family-name:var(--font-outfit)]">
                        {
                          NAV_ITEMS.find((n) => n.id === section)
                            ?.label
                        }
                      </h1>
                      <p className="text-xs opacity-65 mt-1">
                        {sectionVodItems.length + sectionChannels.length}{" "}
                        elementos disponibles en esta sección
                      </p>
                    </div>

                    {availableGenres.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                        {availableGenres.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setSelectedGenre(g)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                              selectedGenre === g
                                ? "bg-[#E50914] text-white"
                                : theme === "light"
                                ? "bg-white border border-neutral-200"
                                : "bg-[#14141A] border border-white/10 text-neutral-300"
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {sectionChannels.length > 0 && (
                    <div>
                      <h2 className="text-base font-bold mb-3">
                        Canales en vivo de{" "}
                        {NAV_ITEMS.find((n) => n.id === section)?.label}
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {sectionChannels.map((ch) => (
                          <ChannelCard
                            key={`sec-ch-${ch.id}`}
                            channel={ch}
                            isFavorite={favChannelIds.has(ch.id)}
                            theme={theme}
                            onPlay={handlePlayChannel}
                            onToggleFavorite={handleToggleFavorite}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredSectionVod.length > 0 ? (
                    <div className={`grid ${gridColsCls} gap-4`}>
                      {filteredSectionVod.map((item) => (
                        <VodCard
                          key={`sec-vod-${item.id}`}
                          item={item}
                          isFavorite={favVodIds.has(item.id)}
                          historyEntry={historyByVod.get(item.id)}
                          theme={theme}
                          compact={settings.compactMode}
                          onSelect={setSelectedVod}
                          onToggleFavorite={handleToggleFavorite}
                        />
                      ))}
                    </div>
                  ) : (
                    sectionChannels.length === 0 && (
                      <div className="py-12 text-center">
                        <div
                          className={`max-w-md mx-auto rounded-3xl p-8 border ${surfaceCls}`}
                        >
                          <Film className="w-10 h-10 text-[#E50914] mx-auto mb-3" />
                          <h3 className="text-lg font-bold mb-2">
                            Contenido no configurado en esta sección
                          </h3>
                          <p className="text-xs opacity-70 mb-5">
                            Importa una lista compatible o agrega títulos
                            autorizados para{" "}
                            {NAV_ITEMS.find((n) => n.id === section)?.label}.
                          </p>
                          <button
                            type="button"
                            onClick={openAdminPanel}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E50914] text-white text-xs font-bold"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                            Administrar contenido
                          </button>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              {/* ==================== 7. FAVORITOS ==================== */}
              {section === "favorites" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-extrabold font-[family-name:var(--font-outfit)]">
                        Favoritos e Historial
                      </h1>
                      <p className="text-xs opacity-65 mt-1">
                        {favoriteChannels.length} canales ·{" "}
                        {favoriteVods.length} películas/series
                      </p>
                    </div>
                    {(favoriteChannels.length > 0 ||
                      favoriteVods.length > 0) && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/favorites", { method: "DELETE" });
                          await fetchCatalog();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-white/15 hover:border-[#E50914] text-xs font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-[#E50914]" />
                        Limpiar favoritos
                      </button>
                    )}
                  </div>

                  {favoriteChannels.length === 0 &&
                  favoriteVods.length === 0 ? (
                    <div
                      className={`rounded-3xl p-10 text-center border ${surfaceCls}`}
                    >
                      <Star className="w-10 h-10 text-[#E50914] mx-auto mb-3" />
                      <h3 className="text-lg font-bold mb-1">
                        Tu lista de favoritos está vacía
                      </h3>
                      <p className="text-xs opacity-65">
                        Pulsa el ícono de estrella en cualquier canal, película
                        o serie para guardarlo aquí.
                      </p>
                    </div>
                  ) : (
                    <>
                      {favoriteChannels.length > 0 && (
                        <div>
                          <h2 className="text-base font-bold mb-3">
                            Canales favoritos
                          </h2>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {favoriteChannels.map((ch) => (
                              <ChannelCard
                                key={`fav-ch-${ch.id}`}
                                channel={ch}
                                isFavorite
                                theme={theme}
                                onPlay={handlePlayChannel}
                                onToggleFavorite={handleToggleFavorite}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {favoriteVods.length > 0 && (
                        <div>
                          <h2 className="text-base font-bold mb-3">
                            Películas y series favoritas
                          </h2>
                          <div className={`grid ${gridColsCls} gap-4`}>
                            {favoriteVods.map((item) => (
                              <VodCard
                                key={`fav-vod-${item.id}`}
                                item={item}
                                isFavorite
                                historyEntry={historyByVod.get(item.id)}
                                theme={theme}
                                compact={settings.compactMode}
                                onSelect={setSelectedVod}
                                onToggleFavorite={handleToggleFavorite}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Playback History List */}
                  {watchHistory.length > 0 && (
                    <div className="pt-4 border-t border-white/10">
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="text-base font-bold">
                          Historial de reproducción
                        </h2>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/history", { method: "DELETE" });
                            await fetchCatalog();
                          }}
                          className="text-xs font-bold text-[#E50914] hover:underline"
                        >
                          Limpiar historial
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {watchHistory.map((h) => (
                          <div
                            key={`hist-${h.id}`}
                            onClick={() => handleResumeHistory(h)}
                            className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer hover:border-[#E50914] ${surfaceCls}`}
                          >
                            <div className="w-12 h-12 rounded-xl bg-[#E50914]/15 text-[#E50914] flex items-center justify-center shrink-0">
                              <Play className="w-5 h-5 fill-[#E50914]" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">
                                {h.title}
                              </div>
                              <div className="text-[11px] opacity-60 truncate">
                                {h.subtitle || h.itemType}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ==================== 8. BUSCAR ==================== */}
              {section === "search" && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold font-[family-name:var(--font-outfit)] mb-3">
                      Buscar en SALT-PRO
                    </h1>
                    <div className="relative max-w-2xl">
                      <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-[#E50914]" />
                      <input
                        type="text"
                        autoFocus
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Escribe el nombre de un canal, película, serie o género..."
                        className={`w-full pl-12 pr-4 py-3.5 rounded-2xl border text-sm font-medium outline-none ${
                          theme === "light"
                            ? "bg-white border-neutral-300 focus:border-[#E50914]"
                            : "bg-[#121218] border-white/15 focus:border-[#E50914] text-white"
                        }`}
                      />
                    </div>
                  </div>

                  {!searchQuery.trim() ? (
                    <p className="text-sm opacity-65">
                      Ingresa una palabra clave para buscar entre tus{" "}
                      {channels.length} canales y {vodItems.length} títulos
                      configurados.
                    </p>
                  ) : searchResults.channels.length === 0 &&
                    searchResults.vod.length === 0 ? (
                    <div
                      className={`rounded-2xl p-8 text-center border ${surfaceCls}`}
                    >
                      <p className="text-sm opacity-75">
                        No se encontraron resultados para &ldquo;{searchQuery}
                        &rdquo;.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {searchResults.channels.length > 0 && (
                        <div>
                          <h2 className="text-base font-bold mb-3">
                            Canales ({searchResults.channels.length})
                          </h2>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {searchResults.channels.map((ch) => (
                              <ChannelCard
                                key={`srch-ch-${ch.id}`}
                                channel={ch}
                                isFavorite={favChannelIds.has(ch.id)}
                                theme={theme}
                                onPlay={handlePlayChannel}
                                onToggleFavorite={handleToggleFavorite}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                      {searchResults.vod.length > 0 && (
                        <div>
                          <h2 className="text-base font-bold mb-3">
                            Películas y Series ({searchResults.vod.length})
                          </h2>
                          <div className={`grid ${gridColsCls} gap-4`}>
                            {searchResults.vod.map((item) => (
                              <VodCard
                                key={`srch-vod-${item.id}`}
                                item={item}
                                isFavorite={favVodIds.has(item.id)}
                                historyEntry={historyByVod.get(item.id)}
                                theme={theme}
                                compact={settings.compactMode}
                                onSelect={setSelectedVod}
                                onToggleFavorite={handleToggleFavorite}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ==================== 9. CONFIGURACIÓN ==================== */}
              {section === "settings" && (
                <SettingsAndAdminView
                  key={settingsTab}
                  initialTab={settingsTab}
                  settings={settings}
                  sources={sources}
                  channels={channels}
                  vodItems={vodItems}
                  favoritesCount={favorites.length}
                  historyCount={watchHistory.length}
                  onUpdateSettings={handleUpdateSettings}
                  onRefreshCatalog={fetchCatalog}
                  onClearFavorites={async () => {
                    await fetch("/api/favorites", { method: "DELETE" });
                    await fetchCatalog();
                  }}
                  onClearHistory={async () => {
                    await fetch("/api/history", { method: "DELETE" });
                    await fetchCatalog();
                  }}
                  onReplaySplash={() => setShowSplash(true)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Android Mobile Fixed Bottom Navigation Bar */}
      <nav
        className={`md:hidden fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-xl px-2 py-1.5 flex items-center justify-around ${
          theme === "light"
            ? "bg-white/95 border-neutral-200"
            : "bg-[#0A0A0E]/95 border-white/10"
        }`}
      >
        {[
          { id: "home", label: "Inicio", icon: Home },
          { id: "live", label: "TV", icon: Tv },
          { id: "movies", label: "Películas", icon: Film },
          { id: "favorites", label: "Favoritos", icon: Star },
          { id: "settings", label: "Ajustes", icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={`bottom-${tab.id}`}
              type="button"
              onClick={() => {
                setSection(tab.id as NavSection);
                setMobileMenuOpen(false);
              }}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors ${
                active
                  ? "text-[#E50914]"
                  : theme === "light"
                  ? "text-neutral-500"
                  : "text-neutral-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Movie / Series Detail Modal */}
      {selectedVod && (
        <VodDetailModal
          item={selectedVod}
          isFavorite={favVodIds.has(selectedVod.id)}
          watchHistory={watchHistory}
          theme={theme}
          onClose={() => setSelectedVod(null)}
          onPlayMovie={handlePlayMovie}
          onPlayEpisode={handlePlayEpisode}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {/* Professional Fullscreen Streaming Video Player */}
      {playerItem && (
        <VideoPlayerModal
          item={playerItem}
          settings={settings}
          channels={channels}
          epgPrograms={epgPrograms}
          onClose={() => setPlayerItem(null)}
          onSelectChannel={handlePlayChannel}
          onPlayNextEpisode={nextEpisodeHandler}
          onSaveProgress={handleSaveProgress}
        />
      )}
    </div>
  );
}
