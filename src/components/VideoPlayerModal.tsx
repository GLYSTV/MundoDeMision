"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  X,
  Subtitles,
  Languages,
  Sliders,
  Tv,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Radio,
  Smartphone,
} from "lucide-react";
import type {
  Channel,
  EpgProgram,
  PlayerItem,
  UserSettings,
} from "@/types/media";

interface VideoPlayerModalProps {
  item: PlayerItem;
  settings: UserSettings;
  channels: Channel[];
  epgPrograms: EpgProgram[];
  onClose: () => void;
  onSelectChannel: (channel: Channel) => void;
  onPlayNextEpisode?: () => void;
  onSaveProgress: (payload: {
    itemType: "channel" | "vod" | "episode";
    itemId: number;
    vodId?: number;
    title: string;
    subtitle?: string | null;
    posterUrl?: string | null;
    streamUrl: string;
    positionSeconds: number;
    durationSeconds: number;
  }) => void;
}

function formatTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return "00:00";
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function VideoPlayerModal({
  item,
  settings,
  channels,
  epgPrograms,
  onClose,
  onSelectChannel,
  onPlayNextEpisode,
  onSaveProgress,
}: VideoPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedTimeRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isBuffering, setIsBuffering] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(item.startPositionSeconds || 0);
  const [duration, setDuration] = useState(item.durationSeconds || 0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  const [objectFitMode, setObjectFitMode] = useState<"contain" | "cover">(
    "contain"
  );
  const [controlsVisible, setControlsVisible] = useState(true);

  // Panels inside player
  const [showChannelDrawer, setShowChannelDrawer] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState<
    null | "quality" | "audio" | "subtitles"
  >(null);

  // HLS Adaptive tracks
  const [hlsLevels, setHlsLevels] = useState<
    Array<{ index: number; height: number; bitrate: number }>
  >([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(-1);
  const [hlsAudioTracks, setHlsAudioTracks] = useState<
    Array<{ id: number; name: string; lang?: string }>
  >([]);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState<number>(0);
  const [hlsSubTracks, setHlsSubTracks] = useState<
    Array<{ id: number; name: string; lang?: string }>
  >([]);
  const [selectedSubTrack, setSelectedSubTrack] = useState<number>(-1);
  const [reloadNonce, setReloadNonce] = useState(0);

  const saveProgressNow = useCallback(
    (posSec: number, durSec: number) => {
      onSaveProgress({
        itemType: item.itemType,
        itemId: item.itemId,
        vodId: item.vodId,
        title: item.title,
        subtitle: item.subtitle,
        posterUrl: item.posterUrl,
        streamUrl: item.streamUrl,
        positionSeconds: Math.floor(posSec),
        durationSeconds: Math.floor(durSec || item.durationSeconds || 0),
      });
    },
    [item, onSaveProgress]
  );

  const resetHideTimer = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (!showChannelDrawer && !showSettingsMenu) {
        setControlsVisible(false);
      }
    }, (settings.controlsTimeoutSec || 4) * 1000);
  }, [settings.controlsTimeoutSec, showChannelDrawer, showSettingsMenu]);

  useEffect(() => {
    resetHideTimer();
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [resetHideTimer]);

  // Initialize video / HLS stream
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setIsBuffering(true);
    setErrorMsg(null);
    setHlsLevels([]);
    setHlsAudioTracks([]);
    setHlsSubTracks([]);
    setSelectedLevel(-1);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const url = item.streamUrl;
    const isHlsUrl = /\.m3u8(\?|$)/i.test(url) || url.includes("m3u8");

    const applyInitialPosition = () => {
      if (
        !item.isLive &&
        item.startPositionSeconds &&
        item.startPositionSeconds > 3
      ) {
        try {
          video.currentTime = item.startPositionSeconds;
        } catch {
          // ignore seek before ready
        }
      }
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    };

    if (isHlsUrl && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: item.isLive,
        backBufferLength: 60,
      });
      hlsRef.current = hls;

      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        const levels = data.levels.map((lvl, idx) => ({
          index: idx,
          height: lvl.height || 0,
          bitrate: lvl.bitrate || 0,
        }));
        setHlsLevels(levels);

        // Apply preferred default quality if configured
        if (settings.defaultQuality !== "auto" && levels.length > 0) {
          const targetH = parseInt(settings.defaultQuality, 10);
          if (!isNaN(targetH)) {
            const found = levels.find((l) => l.height === targetH);
            if (found) {
              hls.currentLevel = found.index;
              setSelectedLevel(found.index);
            }
          }
        }
        applyInitialPosition();
      });

      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_e, data) => {
        setHlsAudioTracks(
          data.audioTracks.map((t, idx) => ({
            id: idx,
            name: t.name || t.lang || `Audio ${idx + 1}`,
            lang: t.lang,
          }))
        );
      });

      hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (_e, data) => {
        setHlsSubTracks(
          data.subtitleTracks.map((t, idx) => ({
            id: idx,
            name: t.name || t.lang || `Subtítulo ${idx + 1}`,
            lang: t.lang,
          }))
        );
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setErrorMsg(
              "Error de red al conectar con el flujo de video. Verifica la fuente o CORS."
            );
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setErrorMsg(
              "No se pudo decodificar este flujo de streaming en el dispositivo."
            );
          }
          setIsBuffering(false);
        }
      });
    } else {
      video.src = url;
      video.addEventListener("loadedmetadata", applyInitialPosition, {
        once: true,
      });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [item.streamUrl, item.isLive, item.startPositionSeconds, settings.defaultQuality, reloadNonce]);

  // Listen fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Periodic watch progress save
  useEffect(() => {
    const interval = setInterval(() => {
      const video = videoRef.current;
      if (!video || video.paused) return;
      const pos = video.currentTime || 0;
      const dur = video.duration || item.durationSeconds || 0;
      if (Math.abs(pos - lastSavedTimeRef.current) >= 5 || item.isLive) {
        lastSavedTimeRef.current = pos;
        saveProgressNow(pos, isFinite(dur) ? dur : 0);
      }
    }, 8000);
    return () => clearInterval(interval);
  }, [item.durationSeconds, item.isLive, saveProgressNow]);

  const handleClose = () => {
    const video = videoRef.current;
    if (video) {
      saveProgressNow(
        video.currentTime || 0,
        isFinite(video.duration) ? video.duration : item.durationSeconds || 0
      );
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    const scr = window.screen as Screen & {
      orientation?: { unlock?: () => void };
    };
    if (scr.orientation?.unlock) {
      try {
        scr.orientation.unlock();
      } catch {
        // ignore
      }
    }
    onClose();
  };

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    resetHideTimer();
    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
      saveProgressNow(
        video.currentTime || 0,
        isFinite(video.duration) ? video.duration : item.durationSeconds || 0
      );
    }
  };

  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (!video || item.isLive) return;
    resetHideTimer();
    const target = Math.max(
      0,
      Math.min(video.duration || duration || 0, (video.currentTime || 0) + delta)
    );
    video.currentTime = target;
    setCurrentTime(target);
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video || item.isLive) return;
    resetHideTimer();
    const val = Number(e.target.value);
    video.currentTime = val;
    setCurrentTime(val);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    const val = Number(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (video) {
      video.volume = val;
      video.muted = val === 0;
    }
    resetHideTimer();
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    resetHideTimer();
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    resetHideTimer();
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback for mobile browsers without requestFullscreen
      setIsFullscreen((prev) => !prev);
    }
  };

  const toggleLandscapeRotation = async () => {
    resetHideTimer();
    const next = !isLandscape;
    setIsLandscape(next);
    const scr = window.screen as Screen & {
      orientation?: {
        lock?: (mode: string) => Promise<void>;
        unlock?: () => void;
      };
    };
    try {
      if (next && scr.orientation?.lock) {
        if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
          await containerRef.current.requestFullscreen().catch(() => {});
        }
        await scr.orientation.lock("landscape");
        // Native orientation succeeded, no CSS simulation needed if width > height
      } else if (!next && scr.orientation?.unlock) {
        scr.orientation.unlock();
      }
    } catch {
      // Simulated CSS landscape class remains active when native lock is unsupported
    }
  };

  const handleQualitySelect = (levelIdx: number) => {
    setSelectedLevel(levelIdx);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIdx;
    }
    setShowSettingsMenu(null);
  };

  const handleAudioSelect = (trackIdx: number) => {
    setSelectedAudioTrack(trackIdx);
    if (hlsRef.current) {
      hlsRef.current.audioTrack = trackIdx;
    }
    setShowSettingsMenu(null);
  };

  const handleSubtitleSelect = (trackIdx: number) => {
    setSelectedSubTrack(trackIdx);
    if (hlsRef.current) {
      hlsRef.current.subtitleTrack = trackIdx;
    }
    const video = videoRef.current;
    if (video && video.textTracks) {
      for (let i = 0; i < video.textTracks.length; i++) {
        video.textTracks[i].mode = i === trackIdx ? "showing" : "disabled";
      }
    }
    setShowSettingsMenu(null);
  };

  const currentChannelIdx = item.isLive
    ? channels.findIndex((c) => c.id === item.itemId)
    : -1;

  const zapChannel = (dir: -1 | 1) => {
    if (channels.length <= 1 || currentChannelIdx === -1) return;
    const nextIdx =
      (currentChannelIdx + dir + channels.length) % channels.length;
    onSelectChannel(channels[nextIdx]);
  };

  const currentEpg = item.epgChannelId
    ? epgPrograms.find((p) => {
        const now = Date.now();
        return (
          p.epgChannelId === item.epgChannelId &&
          new Date(p.startTime).getTime() <= now &&
          new Date(p.endTime).getTime() >= now
        );
      })
    : null;

  const useCssLandscape =
    isLandscape &&
    typeof window !== "undefined" &&
    window.innerWidth < window.innerHeight;

  return (
    <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
      <div
        ref={containerRef}
        onMouseMove={resetHideTimer}
        onTouchStart={resetHideTimer}
        className={`relative w-full h-full bg-black flex items-center justify-center overflow-hidden select-none ${
          useCssLandscape ? "player-simulated-landscape" : ""
        }`}
      >
        {/* HTML5 Video Element */}
        <video
          ref={videoRef}
          playsInline
          crossOrigin="anonymous"
          onClick={() => {
            if (controlsVisible) togglePlay();
            else resetHideTimer();
          }}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => {
            setIsBuffering(false);
            setIsPlaying(true);
          }}
          onCanPlay={() => setIsBuffering(false)}
          onTimeUpdate={() => {
            const v = videoRef.current;
            if (v) {
              setCurrentTime(v.currentTime || 0);
              if (isFinite(v.duration) && v.duration > 0) {
                setDuration(v.duration);
              }
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
            if (settings.autoPlayNext && onPlayNextEpisode) {
              onPlayNextEpisode();
            }
          }}
          onError={() => {
            setIsBuffering(false);
            setErrorMsg(
              "El contenido no está disponible o el enlace no es compatible con este navegador."
            );
          }}
          className={`w-full h-full transition-all duration-300 ${
            objectFitMode === "cover" ? "object-cover" : "object-contain"
          }`}
        >
          {(item.subtitleTracks || []).map((sub, idx) =>
            sub.url ? (
              <track
                key={`${sub.lang}-${idx}`}
                kind="subtitles"
                label={sub.label}
                srcLang={sub.lang}
                src={sub.url}
              />
            ) : null
          )}
        </video>

        {/* Buffering Spinner */}
        {isBuffering && !errorMsg && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-black/30">
            <div className="w-12 h-12 rounded-full border-4 border-white/20 border-t-[#E50914] animate-spin" />
            <span className="mt-3 text-xs uppercase tracking-widest text-white/80 font-semibold">
              Cargando señal...
            </span>
          </div>
        )}

        {/* Stream Error Overlay */}
        {errorMsg && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/90 p-6">
            <div className="max-w-md w-full rounded-2xl bg-[#121218] border border-[#E50914]/40 p-6 text-center shadow-2xl">
              <AlertTriangle className="w-12 h-12 text-[#E50914] mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white mb-2">
                Reproducción no disponible
              </h3>
              <p className="text-sm text-neutral-300 mb-5">{errorMsg}</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setReloadNonce((n) => n + 1);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white text-sm font-semibold transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reintentar
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors"
                >
                  Cerrar reproductor
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Top Bar Controls */}
        <div
          className={`absolute inset-x-0 top-0 z-20 p-4 sm:p-6 bg-gradient-to-b from-black/90 via-black/50 to-transparent transition-opacity duration-300 ${
            controlsVisible
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleClose}
                className="p-2.5 rounded-full bg-white/10 hover:bg-[#E50914] text-white transition-colors shrink-0"
                title="Cerrar reproductor"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {item.isLive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E50914] text-[10px] font-bold uppercase tracking-wider text-white">
                      <Radio className="w-3 h-3 animate-pulse" />
                      En Vivo
                    </span>
                  )}
                  <h2 className="text-base sm:text-xl font-bold text-white truncate">
                    {item.title}
                  </h2>
                </div>
                {(currentEpg?.title || item.subtitle) && (
                  <p className="text-xs sm:text-sm text-neutral-300 truncate mt-0.5">
                    {currentEpg
                      ? `Ahora: ${currentEpg.title}`
                      : item.subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {item.isLive && channels.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowChannelDrawer((s) => !s);
                    setShowSettingsMenu(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    showChannelDrawer
                      ? "bg-[#E50914] text-white"
                      : "bg-white/10 hover:bg-white/20 text-white"
                  }`}
                >
                  <Tv className="w-4 h-4" />
                  <span className="hidden sm:inline">Canales</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setObjectFitMode((m) => (m === "contain" ? "cover" : "contain"))
                }
                className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors hidden sm:inline-flex"
                title="Relación de aspecto"
              >
                {objectFitMode === "contain" ? "Ajustar" : "Llenar"}
              </button>

              <button
                type="button"
                onClick={toggleLandscapeRotation}
                className={`p-2.5 rounded-xl transition-colors ${
                  isLandscape
                    ? "bg-[#E50914] text-white"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
                title="Rotación horizontal"
              >
                <Smartphone
                  className={`w-4 h-4 transition-transform ${
                    isLandscape ? "rotate-90" : ""
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Center Quick Controls */}
        <div
          className={`absolute inset-0 z-10 flex items-center justify-center gap-6 sm:gap-10 pointer-events-none transition-opacity duration-300 ${
            controlsVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          {item.isLive ? (
            <button
              type="button"
              onClick={() => zapChannel(-1)}
              className="pointer-events-auto p-3.5 rounded-full bg-black/60 hover:bg-[#E50914] border border-white/15 text-white transition-all"
              title="Canal anterior"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => seekBy(-10)}
              className="pointer-events-auto flex flex-col items-center justify-center w-14 h-14 rounded-full bg-black/60 hover:bg-[#E50914] border border-white/15 text-white transition-all"
              title="Retroceder 10 segundos"
            >
              <RotateCcw className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-0.5">-10s</span>
            </button>
          )}

          <button
            type="button"
            onClick={togglePlay}
            className="pointer-events-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#E50914] hover:bg-[#ff1e2d] text-white flex items-center justify-center shadow-[0_0_30px_rgba(229,9,20,0.6)] transition-transform active:scale-95"
            title={isPlaying ? "Pausar" : "Reproducir"}
          >
            {isPlaying ? (
              <Pause className="w-8 h-8 fill-white" />
            ) : (
              <Play className="w-8 h-8 fill-white ml-1" />
            )}
          </button>

          {item.isLive ? (
            <button
              type="button"
              onClick={() => zapChannel(1)}
              className="pointer-events-auto p-3.5 rounded-full bg-black/60 hover:bg-[#E50914] border border-white/15 text-white transition-all"
              title="Siguiente canal"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => seekBy(10)}
              className="pointer-events-auto flex flex-col items-center justify-center w-14 h-14 rounded-full bg-black/60 hover:bg-[#E50914] border border-white/15 text-white transition-all"
              title="Avanzar 10 segundos"
            >
              <RotateCw className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-0.5">+10s</span>
            </button>
          )}
        </div>

        {/* Bottom Controls Bar */}
        <div
          className={`absolute inset-x-0 bottom-0 z-20 p-4 sm:p-6 bg-gradient-to-t from-black/95 via-black/70 to-transparent transition-opacity duration-300 ${
            controlsVisible
              ? "opacity-100 pointer-events-auto"
              : "opacity-0 pointer-events-none"
          }`}
        >
          {/* Progress Bar (VOD) */}
          {!item.isLive && (
            <div className="mb-3 flex items-center gap-3">
              <span className="text-xs font-mono text-white/90 w-12 text-right">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(duration, currentTime, 1)}
                value={currentTime}
                onChange={handleScrub}
                className="flex-1 h-1.5 accent-[#E50914] bg-white/25 rounded-lg cursor-pointer"
              />
              <span className="text-xs font-mono text-neutral-400 w-12">
                {formatTime(duration)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap">
            {/* Left controls: Play, Skip, Volume */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="p-2 rounded-lg hover:bg-white/10 text-white"
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5" />
                )}
              </button>

              {!item.isLive && (
                <>
                  <button
                    type="button"
                    onClick={() => seekBy(-10)}
                    className="p-2 rounded-lg hover:bg-white/10 text-white hidden sm:inline-flex"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => seekBy(10)}
                    className="p-2 rounded-lg hover:bg-white/10 text-white hidden sm:inline-flex"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </>
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="p-2 rounded-lg hover:bg-white/10 text-white"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-5 h-5 text-[#E50914]" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-20 sm:w-24 h-1 accent-[#E50914] cursor-pointer"
                />
              </div>
            </div>

            {/* Right controls: Next Ep, Audio, Subtitles, Quality, Fullscreen */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {onPlayNextEpisode && (
                <button
                  type="button"
                  onClick={onPlayNextEpisode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E50914] hover:bg-[#ff1e2d] text-white text-xs font-semibold"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Siguiente episodio</span>
                </button>
              )}

              {/* Audio tracks button */}
              <button
                type="button"
                onClick={() =>
                  setShowSettingsMenu((m) => (m === "audio" ? null : "audio"))
                }
                className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  showSettingsMenu === "audio"
                    ? "bg-[#E50914] text-white"
                    : "hover:bg-white/10 text-white"
                }`}
                title="Pistas de audio"
              >
                <Languages className="w-4 h-4" />
                <span className="hidden md:inline">Audio</span>
              </button>

              {/* Subtitles button */}
              <button
                type="button"
                onClick={() =>
                  setShowSettingsMenu((m) =>
                    m === "subtitles" ? null : "subtitles"
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  showSettingsMenu === "subtitles"
                    ? "bg-[#E50914] text-white"
                    : "hover:bg-white/10 text-white"
                }`}
                title="Subtítulos"
              >
                <Subtitles className="w-4 h-4" />
                <span className="hidden md:inline">Subtítulos</span>
              </button>

              {/* Quality button */}
              <button
                type="button"
                onClick={() =>
                  setShowSettingsMenu((m) =>
                    m === "quality" ? null : "quality"
                  )
                }
                className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  showSettingsMenu === "quality"
                    ? "bg-[#E50914] text-white"
                    : "hover:bg-white/10 text-white"
                }`}
                title="Calidad de video"
              >
                <Sliders className="w-4 h-4" />
                <span className="hidden md:inline">Calidad</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-2 rounded-lg hover:bg-white/10 text-white"
                title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
              >
                {isFullscreen ? (
                  <Minimize className="w-5 h-5" />
                ) : (
                  <Maximize className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Settings Popover (Quality / Audio / Subtitles) */}
        {showSettingsMenu && (
          <div className="absolute right-4 bottom-20 z-30 w-64 rounded-2xl bg-[#111116]/95 backdrop-blur-xl border border-white/15 p-3 shadow-2xl">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
              <span className="text-xs font-bold uppercase tracking-wider text-white">
                {showSettingsMenu === "quality"
                  ? "Calidad de Video"
                  : showSettingsMenu === "audio"
                  ? "Pistas de Audio"
                  : "Subtítulos"}
              </span>
              <button
                type="button"
                onClick={() => setShowSettingsMenu(null)}
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {showSettingsMenu === "quality" && (
              <div className="space-y-1 max-h-52 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => handleQualitySelect(-1)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium ${
                    selectedLevel === -1
                      ? "bg-[#E50914] text-white"
                      : "text-neutral-300 hover:bg-white/10"
                  }`}
                >
                  Automática (Adaptativa)
                </button>
                {hlsLevels.map((lvl) => (
                  <button
                    key={lvl.index}
                    type="button"
                    onClick={() => handleQualitySelect(lvl.index)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium ${
                      selectedLevel === lvl.index
                        ? "bg-[#E50914] text-white"
                        : "text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {lvl.height ? `${lvl.height}p` : `Nivel ${lvl.index + 1}`}{" "}
                    {lvl.bitrate
                      ? `(${Math.round(lvl.bitrate / 1000)} kbps)`
                      : ""}
                  </button>
                ))}
                {hlsLevels.length === 0 && (
                  <p className="text-[11px] text-neutral-400 px-2 py-1">
                    La fuente actual transmite en calidad única directa.
                  </p>
                )}
              </div>
            )}

            {showSettingsMenu === "audio" && (
              <div className="space-y-1 max-h-52 overflow-y-auto">
                {hlsAudioTracks.length > 0 ? (
                  hlsAudioTracks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleAudioSelect(t.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium ${
                        selectedAudioTrack === t.id
                          ? "bg-[#E50914] text-white"
                          : "text-neutral-300 hover:bg-white/10"
                      }`}
                    >
                      {t.name} {t.lang ? `(${t.lang.toUpperCase()})` : ""}
                    </button>
                  ))
                ) : (item.audioTracks || []).length > 0 ? (
                  (item.audioTracks || []).map((t, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-2 rounded-xl text-xs text-neutral-200 bg-white/5"
                    >
                      {t.label} ({t.lang.toUpperCase()})
                    </div>
                  ))
                ) : (
                  <p className="text-[11px] text-neutral-400 px-2 py-1">
                    Audio predeterminado del flujo activo. No hay pistas múltiples declaradas.
                  </p>
                )}
              </div>
            )}

            {showSettingsMenu === "subtitles" && (
              <div className="space-y-1 max-h-52 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => handleSubtitleSelect(-1)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium ${
                    selectedSubTrack === -1
                      ? "bg-[#E50914] text-white"
                      : "text-neutral-300 hover:bg-white/10"
                  }`}
                >
                  Desactivados
                </button>
                {hlsSubTracks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSubtitleSelect(t.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium ${
                      selectedSubTrack === t.id
                        ? "bg-[#E50914] text-white"
                        : "text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
                {(item.subtitleTracks || []).map((sub, idx) => (
                  <button
                    key={`ext-sub-${idx}`}
                    type="button"
                    onClick={() => handleSubtitleSelect(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium ${
                      selectedSubTrack === idx
                        ? "bg-[#E50914] text-white"
                        : "text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {sub.label} ({sub.lang.toUpperCase()})
                  </button>
                ))}
                {hlsSubTracks.length === 0 &&
                  (item.subtitleTracks || []).length === 0 && (
                    <p className="text-[11px] text-neutral-400 px-2 py-1">
                      No hay pistas de subtítulos disponibles para este contenido.
                    </p>
                  )}
              </div>
            )}
          </div>
        )}

        {/* Quick Channel Switcher Drawer */}
        {showChannelDrawer && item.isLive && (
          <div className="absolute right-0 top-0 bottom-0 z-30 w-72 sm:w-80 bg-[#0A0A0E]/95 backdrop-blur-xl border-l border-white/15 flex flex-col">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <Tv className="w-4 h-4 text-[#E50914]" />
                Cambio rápido de canal
              </span>
              <button
                type="button"
                onClick={() => setShowChannelDrawer(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5 salt-scrollbar">
              {channels.map((ch) => {
                const active = ch.id === item.itemId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      onSelectChannel(ch);
                      setShowChannelDrawer(false);
                    }}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors ${
                      active
                        ? "bg-[#E50914] text-white"
                        : "bg-white/5 hover:bg-white/10 text-neutral-200"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-black/50 flex items-center justify-center overflow-hidden shrink-0 border border-white/10">
                      {ch.logoUrl ? (
                        <img
                          src={ch.logoUrl}
                          alt={ch.name}
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-xs font-bold">
                          {ch.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate">
                        {ch.name}
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          active ? "text-white/80" : "text-neutral-400"
                        }`}
                      >
                        {ch.category} · {ch.quality || "HD"}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
