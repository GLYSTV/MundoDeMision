"use client";

import React, { useState } from "react";
import {
  Settings,
  Database,
  Sun,
  Moon,
  Upload,
  Link2,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Power,
  Film,
  Tv,
  CalendarClock,
  Star,
  History,
  Sparkles,
  FileCode2,
} from "lucide-react";
import type {
  Channel,
  MediaSource,
  UserSettings,
  VodItem,
} from "@/types/media";

interface SettingsAndAdminViewProps {
  initialTab?: "personalization" | "admin";
  settings: UserSettings;
  sources: MediaSource[];
  channels: Channel[];
  vodItems: VodItem[];
  favoritesCount: number;
  historyCount: number;
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  onRefreshCatalog: () => Promise<void>;
  onClearFavorites: () => Promise<void>;
  onClearHistory: () => Promise<void>;
  onReplaySplash: () => void;
}

export function SettingsAndAdminView({
  initialTab = "personalization",
  settings,
  sources,
  channels,
  vodItems,
  favoritesCount,
  historyCount,
  onUpdateSettings,
  onRefreshCatalog,
  onClearFavorites,
  onClearHistory,
  onReplaySplash,
}: SettingsAndAdminViewProps) {
  const [activeTab, setActiveTab] = useState<"personalization" | "admin">(
    initialTab
  );
  const [adminSubTab, setAdminSubTab] = useState<
    "import" | "manual" | "manage"
  >("import");

  // Feedback banner
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  // Import state
  const [importType, setImportType] = useState<"m3u" | "json" | "epg">("m3u");
  const [importName, setImportName] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [importRaw, setImportRaw] = useState("");
  const [importMode, setImportMode] = useState<
    "auto" | "live" | "movies" | "series"
  >("auto");
  const [showJsonSchema, setShowJsonSchema] = useState(false);

  // Manual Creation Forms
  const [manualType, setManualType] = useState<
    "channel" | "movie" | "series" | "episode" | "epg"
  >("channel");

  // Manual Channel
  const [chName, setChName] = useState("");
  const [chStreamUrl, setChStreamUrl] = useState("");
  const [chLogoUrl, setChLogoUrl] = useState("");
  const [chCategory, setChCategory] = useState("Entretenimiento");
  const [chQuality, setChQuality] = useState("HD");
  const [chEpgId, setChEpgId] = useState("");

  // Manual VOD
  const [vodTitle, setVodTitle] = useState("");
  const [vodSection, setVodSection] = useState<
    "movies" | "series" | "sports" | "kids"
  >("movies");
  const [vodYear, setVodYear] = useState("");
  const [vodGenre, setVodGenre] = useState("");
  const [vodQuality, setVodQuality] = useState("1080p");
  const [vodSynopsis, setVodSynopsis] = useState("");
  const [vodPosterUrl, setVodPosterUrl] = useState("");
  const [vodBackdropUrl, setVodBackdropUrl] = useState("");
  const [vodStreamUrl, setVodStreamUrl] = useState("");
  const [vodFeatured, setVodFeatured] = useState(true);

  // Manual Episode
  const [epVodId, setEpVodId] = useState<string>("");
  const [epSeason, setEpSeason] = useState("1");
  const [epNumber, setEpNumber] = useState("1");
  const [epTitle, setEpTitle] = useState("");
  const [epStreamUrl, setEpStreamUrl] = useState("");
  const [epSynopsis, setEpSynopsis] = useState("");

  // Manual EPG
  const [epgChanId, setEpgChanId] = useState("");
  const [epgTitle, setEpgTitle] = useState("");
  const [epgDesc, setEpgDesc] = useState("");
  const [epgStart, setEpgStart] = useState("");
  const [epgEnd, setEpgEnd] = useState("");

  const theme = settings.theme;
  const cardCls =
    theme === "light"
      ? "bg-white border-neutral-200 shadow-sm"
      : "bg-[#121218] border-white/10";
  const inputCls =
    theme === "light"
      ? "bg-neutral-50 border-neutral-300 text-neutral-900 focus:border-[#E50914]"
      : "bg-[#09090D] border-white/15 text-white focus:border-[#E50914]";

  const seriesList = vodItems.filter((v) => v.type === "series");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!importName) {
      setImportName(file.name.replace(/\.[^.]+$/, ""));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImportRaw(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: importName.trim(),
          sourceType: importType,
          url: importUrl.trim() || null,
          rawContent: importRaw.trim() || null,
          targetMode: importMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error al importar la fuente");
      }
      setStatusMsg({
        type: "success",
        text: `Fuente "${data.source.name}" importada correctamente (${data.imported} elementos procesados).`,
      });
      setImportName("");
      setImportUrl("");
      setImportRaw("");
      await onRefreshCatalog();
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Error de importación",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      if (manualType === "channel") {
        const res = await fetch("/api/channels", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: chName,
            streamUrl: chStreamUrl,
            logoUrl: chLogoUrl || null,
            category: chCategory,
            quality: chQuality,
            epgChannelId: chEpgId || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setChName("");
        setChStreamUrl("");
        setChLogoUrl("");
        setChEpgId("");
        setStatusMsg({
          type: "success",
          text: `Canal "${data.channel.name}" agregado.`,
        });
      } else if (manualType === "movie" || manualType === "series") {
        const res = await fetch("/api/vod", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: manualType,
            section: manualType === "series" ? (vodSection === "kids" ? "kids" : "series") : vodSection,
            title: vodTitle,
            year: vodYear ? Number(vodYear) : null,
            genre: vodGenre || null,
            quality: vodQuality,
            synopsis: vodSynopsis || null,
            posterUrl: vodPosterUrl || null,
            backdropUrl: vodBackdropUrl || null,
            streamUrl: manualType === "movie" ? vodStreamUrl : null,
            isFeatured: vodFeatured,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setVodTitle("");
        setVodStreamUrl("");
        setVodSynopsis("");
        setVodPosterUrl("");
        setVodBackdropUrl("");
        setStatusMsg({
          type: "success",
          text: `${manualType === "series" ? "Serie" : "Contenido"} "${data.vodItem.title}" guardado.`,
        });
      } else if (manualType === "episode") {
        const res = await fetch("/api/vod", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "add_episode",
            vodId: Number(epVodId),
            seasonNumber: Number(epSeason),
            episodeNumber: Number(epNumber),
            title: epTitle,
            streamUrl: epStreamUrl,
            synopsis: epSynopsis || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setEpTitle("");
        setEpStreamUrl("");
        setEpSynopsis("");
        setStatusMsg({
          type: "success",
          text: `Episodio "${data.episode.title}" agregado a la serie.`,
        });
      } else if (manualType === "epg") {
        const res = await fetch("/api/epg", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            epgChannelId: epgChanId,
            title: epgTitle,
            description: epgDesc || null,
            startTime: epgStart,
            endTime: epgEnd,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setEpgTitle("");
        setEpgDesc("");
        setStatusMsg({
          type: "success",
          text: `Programa EPG "${data.program.title}" guardado.`,
        });
      }

      await onRefreshCatalog();
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Error al guardar",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSourceAction = async (
    id: number,
    action: "toggle" | "sync" | "delete"
  ) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      if (action === "delete") {
        await fetch(`/api/sources?id=${id}`, { method: "DELETE" });
        setStatusMsg({
          type: "success",
          text: "Fuente y su contenido asociado eliminados.",
        });
      } else {
        const res = await fetch("/api/sources", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            action: action === "sync" ? "sync" : "toggle",
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setStatusMsg({
          type: "success",
          text:
            action === "sync"
              ? "Fuente sincronizada correctamente."
              : "Estado de la fuente actualizado.",
        });
      }
      await onRefreshCatalog();
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Error al modificar fuente",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleFeatured = async (item: VodItem) => {
    await fetch("/api/vod", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isFeatured: !item.isFeatured }),
    });
    await onRefreshCatalog();
  };

  const handleDeleteItem = async (type: "channel" | "vod", id: number) => {
    await fetch(`/api/${type === "channel" ? "channels" : "vod"}?id=${id}`, {
      method: "DELETE",
    });
    await onRefreshCatalog();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-[family-name:var(--font-outfit)]">
            Configuración y Contenido
          </h1>
          <p className="text-sm opacity-70 mt-1">
            Personaliza SALT-PRO y administra fuentes y catálogos autorizados.
          </p>
        </div>

        <div
          className={`inline-flex p-1 rounded-2xl border ${
            theme === "light"
              ? "bg-neutral-100 border-neutral-200"
              : "bg-[#121218] border-white/10"
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab("personalization")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "personalization"
                ? "bg-[#E50914] text-white shadow"
                : "opacity-75 hover:opacity-100"
            }`}
          >
            <Settings className="w-4 h-4" />
            Personalización
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("admin")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "admin"
                ? "bg-[#E50914] text-white shadow"
                : "opacity-75 hover:opacity-100"
            }`}
          >
            <Database className="w-4 h-4" />
            Administración de Contenido
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-3 p-4 rounded-2xl border text-sm font-medium ${
            statusMsg.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : "bg-[#E50914]/15 border-[#E50914]/40 text-[#ff4d58]"
          }`}
        >
          {statusMsg.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* TAB 1: PERSONALIZATION */}
      {activeTab === "personalization" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Appearance */}
          <div className={`rounded-2xl border p-6 space-y-5 ${cardCls}`}>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#E50914]" />
              Apariencia e Interfaz
            </h2>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider opacity-60 block mb-2">
                Tema visual (Identidad Rojo · Negro · Blanco)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: "dark" })}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-bold transition-all ${
                    settings.theme === "dark"
                      ? "bg-[#E50914] border-[#E50914] text-white"
                      : "border-white/15 opacity-75 hover:opacity-100"
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  Oscuro Premium
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ theme: "light" })}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-sm font-bold transition-all ${
                    settings.theme === "light"
                      ? "bg-[#E50914] border-[#E50914] text-white"
                      : "border-neutral-300/30 opacity-75 hover:opacity-100"
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  Claro Elegante
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 py-2 border-t border-white/10">
              <div>
                <div className="text-sm font-bold">
                  Splash screen animado al iniciar
                </div>
                <div className="text-xs opacity-60">
                  Muestra la introducción animada de SALT-PRO
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showSplash}
                onChange={(e) =>
                  onUpdateSettings({ showSplash: e.target.checked })
                }
                className="w-5 h-5 accent-[#E50914] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-2 border-t border-white/10">
              <div>
                <div className="text-sm font-bold">Modo compacto de tarjetas</div>
                <div className="text-xs opacity-60">
                  Muestra más títulos por fila en teléfonos y tablets
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.compactMode}
                onChange={(e) =>
                  onUpdateSettings({ compactMode: e.target.checked })
                }
                className="w-5 h-5 accent-[#E50914] cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={onReplaySplash}
              className="w-full py-2.5 rounded-xl border border-[#E50914]/50 text-[#E50914] hover:bg-[#E50914] hover:text-white text-xs font-bold transition-colors"
            >
              Previsualizar Splash Screen SALT-PRO
            </button>
          </div>

          {/* Player Settings */}
          <div className={`rounded-2xl border p-6 space-y-5 ${cardCls}`}>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Film className="w-5 h-5 text-[#E50914]" />
              Reproductor y Calidad
            </h2>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider opacity-60 block mb-2">
                Calidad de video predeterminada
              </label>
              <select
                value={settings.defaultQuality}
                onChange={(e) =>
                  onUpdateSettings({ defaultQuality: e.target.value })
                }
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium outline-none ${inputCls}`}
              >
                <option value="auto">Automática (Adaptativa HLS)</option>
                <option value="1080">1080p Full HD</option>
                <option value="720">720p HD</option>
                <option value="480">480p Ahorro de datos</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider opacity-60 block mb-2">
                  Audio preferido
                </label>
                <select
                  value={settings.preferredAudioLang}
                  onChange={(e) =>
                    onUpdateSettings({ preferredAudioLang: e.target.value })
                  }
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                >
                  <option value="es">Español</option>
                  <option value="en">Inglés</option>
                  <option value="pt">Portugués</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider opacity-60 block mb-2">
                  Subtítulos
                </label>
                <select
                  value={settings.preferredSubLang}
                  onChange={(e) =>
                    onUpdateSettings({ preferredSubLang: e.target.value })
                  }
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                >
                  <option value="es">Español</option>
                  <option value="en">Inglés</option>
                  <option value="off">Desactivados</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider opacity-60 block mb-2">
                Ocultar controles tras ({settings.controlsTimeoutSec}s)
              </label>
              <input
                type="range"
                min={2}
                max={10}
                value={settings.controlsTimeoutSec}
                onChange={(e) =>
                  onUpdateSettings({
                    controlsTimeoutSec: Number(e.target.value),
                  })
                }
                className="w-full accent-[#E50914]"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-2 border-t border-white/10">
              <div>
                <div className="text-sm font-bold">
                  Reproducción automática de siguiente episodio
                </div>
                <div className="text-xs opacity-60">
                  Continúa al próximo episodio al finalizar una serie
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoPlayNext}
                onChange={(e) =>
                  onUpdateSettings({ autoPlayNext: e.target.checked })
                }
                className="w-5 h-5 accent-[#E50914] cursor-pointer"
              />
            </div>
          </div>

          {/* Favorites & History Management */}
          <div
            className={`md:col-span-2 rounded-2xl border p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${cardCls}`}
          >
            <div>
              <h3 className="text-base font-bold">
                Administración de Favoritos e Historial
              </h3>
              <p className="text-xs opacity-65 mt-1">
                Actualmente tienes {favoritesCount} favoritos guardados y{" "}
                {historyCount} registros de reproducción.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onClearFavorites}
                disabled={favoritesCount === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 hover:border-[#E50914] text-xs font-bold disabled:opacity-40 transition-colors"
              >
                <Star className="w-4 h-4 text-[#E50914]" />
                Limpiar Favoritos
              </button>
              <button
                type="button"
                onClick={onClearHistory}
                disabled={historyCount === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 hover:border-[#E50914] text-xs font-bold disabled:opacity-40 transition-colors"
              >
                <History className="w-4 h-4 text-[#E50914]" />
                Limpiar Historial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONTENT & SOURCE ADMINISTRATION */}
      {activeTab === "admin" && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "import", label: "Importar Listas / API / EPG" },
              { id: "manual", label: "Agregar Contenido Manual" },
              {
                id: "manage",
                label: `Fuentes y Catálogo (${sources.length})`,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setAdminSubTab(t.id as "import" | "manual" | "manage")
                }
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors border ${
                  adminSubTab === t.id
                    ? "bg-[#E50914] border-[#E50914] text-white"
                    : theme === "light"
                    ? "bg-white border-neutral-200 text-neutral-700"
                    : "bg-[#121218] border-white/10 text-neutral-300 hover:bg-white/5"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* SUBTAB A: IMPORT M3U / JSON / EPG */}
          {adminSubTab === "import" && (
            <form
              onSubmit={handleImportSubmit}
              className={`rounded-2xl border p-6 space-y-5 ${cardCls}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">
                    Importar fuente autorizada
                  </h2>
                  <p className="text-xs opacity-65 mt-0.5">
                    Carga únicamente listas M3U/M3U8, catálogos JSON o guías
                    XMLTV autorizadas.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowJsonSchema((s) => !s)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E50914] hover:underline"
                >
                  <FileCode2 className="w-4 h-4" />
                  {showJsonSchema
                    ? "Ocultar formato JSON"
                    : "Ver formato JSON compatible"}
                </button>
              </div>

              {showJsonSchema && (
                <pre className="p-4 rounded-xl bg-black text-neutral-200 text-[11px] overflow-x-auto border border-white/15">
{`{
  "channels": [
    { "name": "Canal", "category": "Noticias", "streamUrl": "https://.../stream.m3u8", "logoUrl": "https://.../logo.png", "epgChannelId": "canal.1", "quality": "HD" }
  ],
  "vod": [
    { "type": "movie", "section": "movies", "title": "Título", "year": 2025, "genre": "Acción", "quality": "1080p", "posterUrl": "https://.../poster.jpg", "streamUrl": "https://.../video.mp4", "isFeatured": true }
  ],
  "epg": [
    { "epgChannelId": "canal.1", "title": "Programa", "startTime": "2026-01-01T12:00:00Z", "endTime": "2026-01-01T13:00:00Z" }
  ]
}`}
                </pre>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: "m3u",
                    title: "Lista M3U / M3U8",
                    desc: "TV en vivo, películas o series",
                  },
                  {
                    id: "json",
                    title: "Catálogo JSON / API",
                    desc: "Estructura completa con metadatos",
                  },
                  {
                    id: "epg",
                    title: "Guía EPG (XMLTV / JSON)",
                    desc: "Horarios de programación TV",
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setImportType(opt.id as "m3u" | "json" | "epg")
                    }
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      importType === opt.id
                        ? "border-[#E50914] bg-[#E50914]/15"
                        : "border-white/10 hover:border-white/25"
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.title}</div>
                    <div className="text-[11px] opacity-65 mt-0.5">
                      {opt.desc}
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold block mb-1.5">
                    Nombre de la fuente *
                  </label>
                  <input
                    type="text"
                    required
                    value={importName}
                    onChange={(e) => setImportName(e.target.value)}
                    placeholder="Ej. Lista Oficial Canales"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                  />
                </div>

                {importType === "m3u" && (
                  <div>
                    <label className="text-xs font-bold block mb-1.5">
                      Clasificación de elementos M3U
                    </label>
                    <select
                      value={importMode}
                      onChange={(e) =>
                        setImportMode(
                          e.target.value as
                            | "auto"
                            | "live"
                            | "movies"
                            | "series"
                        )
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                    >
                      <option value="auto">
                        Automática (según URL y group-title)
                      </option>
                      <option value="live">Todo como TV en vivo</option>
                      <option value="movies">Todo como Películas VOD</option>
                      <option value="series">Todo como Series</option>
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold block mb-1.5">
                  URL remota autorizada (opcional si pegas el contenido)
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="url"
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    placeholder="https://tu-servidor-autorizado.com/fuente"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold">
                    O pegar contenido / subir archivo local
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#E50914]" />
                    <span>Cargar archivo</span>
                    <input
                      type="file"
                      accept=".m3u,.m3u8,.json,.xml,.txt"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={5}
                  value={importRaw}
                  onChange={(e) => setImportRaw(e.target.value)}
                  placeholder={
                    importType === "m3u"
                      ? "#EXTM3U\n#EXTINF:-1 tvg-id=\"...\" tvg-logo=\"...\" group-title=\"...\",Nombre\nhttps://..."
                      : importType === "json"
                      ? '{ "channels": [...], "vod": [...] }'
                      : "<tv><programme ...>...</programme></tv>"
                  }
                  className={`w-full p-3.5 rounded-xl border text-xs font-mono outline-none ${inputCls}`}
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white text-sm font-bold disabled:opacity-50 shadow-[0_0_20px_rgba(229,9,20,0.4)] transition-all"
              >
                <Upload className="w-4 h-4" />
                {busy ? "Procesando fuente..." : "Importar y guardar"}
              </button>
            </form>
          )}

          {/* SUBTAB B: MANUAL ADD */}
          {adminSubTab === "manual" && (
            <div className={`rounded-2xl border p-6 space-y-5 ${cardCls}`}>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "channel", label: "Canal en vivo", icon: Tv },
                  { id: "movie", label: "Película / VOD", icon: Film },
                  { id: "series", label: "Serie", icon: Film },
                  { id: "episode", label: "Episodio", icon: Plus },
                  { id: "epg", label: "Programa EPG", icon: CalendarClock },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setManualType(
                          item.id as
                            | "channel"
                            | "movie"
                            | "series"
                            | "episode"
                            | "epg"
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                        manualType === item.id
                          ? "bg-[#E50914] border-[#E50914] text-white"
                          : "border-white/15 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleManualSubmit} className="space-y-4">
                {manualType === "channel" && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Nombre del canal *
                        </label>
                        <input
                          required
                          value={chName}
                          onChange={(e) => setChName(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Categoría
                        </label>
                        <select
                          value={chCategory}
                          onChange={(e) => setChCategory(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        >
                          <option value="Entretenimiento">Entretenimiento</option>
                          <option value="Noticias">Noticias</option>
                          <option value="Deportes">Deportes</option>
                          <option value="Películas">Películas</option>
                          <option value="Música">Música</option>
                          <option value="Infantil">Infantil</option>
                          <option value="Internacionales">Internacionales</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold block mb-1">
                        URL del stream (HLS .m3u8 / MP4) *
                      </label>
                      <input
                        type="url"
                        required
                        value={chStreamUrl}
                        onChange={(e) => setChStreamUrl(e.target.value)}
                        placeholder="https://..."
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          URL del logo
                        </label>
                        <input
                          type="url"
                          value={chLogoUrl}
                          onChange={(e) => setChLogoUrl(e.target.value)}
                          placeholder="https://..."
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Calidad
                        </label>
                        <input
                          value={chQuality}
                          onChange={(e) => setChQuality(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          ID de guía EPG
                        </label>
                        <input
                          value={chEpgId}
                          onChange={(e) => setChEpgId(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                    </div>
                  </>
                )}

                {(manualType === "movie" || manualType === "series") && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Título *
                        </label>
                        <input
                          required
                          value={vodTitle}
                          onChange={(e) => setVodTitle(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Sección
                        </label>
                        <select
                          value={vodSection}
                          onChange={(e) =>
                            setVodSection(
                              e.target.value as
                                | "movies"
                                | "series"
                                | "sports"
                                | "kids"
                            )
                          }
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        >
                          {manualType === "movie" && (
                            <option value="movies">Películas</option>
                          )}
                          {manualType === "series" && (
                            <option value="series">Series</option>
                          )}
                          <option value="sports">Deportes</option>
                          <option value="kids">Infantil</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Año
                        </label>
                        <input
                          type="number"
                          value={vodYear}
                          onChange={(e) => setVodYear(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Género
                        </label>
                        <input
                          value={vodGenre}
                          onChange={(e) => setVodGenre(e.target.value)}
                          placeholder="Acción, Documental..."
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Calidad
                        </label>
                        <input
                          value={vodQuality}
                          onChange={(e) => setVodQuality(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                    </div>
                    {manualType === "movie" && (
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          URL del video (.m3u8 / .mp4) *
                        </label>
                        <input
                          type="url"
                          required
                          value={vodStreamUrl}
                          onChange={(e) => setVodStreamUrl(e.target.value)}
                          placeholder="https://..."
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          URL de portada (Poster)
                        </label>
                        <input
                          type="url"
                          value={vodPosterUrl}
                          onChange={(e) => setVodPosterUrl(e.target.value)}
                          placeholder="https://..."
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          URL de fondo (Banner)
                        </label>
                        <input
                          type="url"
                          value={vodBackdropUrl}
                          onChange={(e) => setVodBackdropUrl(e.target.value)}
                          placeholder="https://..."
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold block mb-1">
                        Sinopsis
                      </label>
                      <textarea
                        rows={3}
                        value={vodSynopsis}
                        onChange={(e) => setVodSynopsis(e.target.value)}
                        className={`w-full p-3 rounded-xl border text-sm outline-none ${inputCls}`}
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={vodFeatured}
                        onChange={(e) => setVodFeatured(e.target.checked)}
                        className="w-4 h-4 accent-[#E50914]"
                      />
                      Destacar en el banner principal de Inicio
                    </label>
                  </>
                )}

                {manualType === "episode" && (
                  <>
                    <div>
                      <label className="text-xs font-bold block mb-1">
                        Serie destino *
                      </label>
                      <select
                        required
                        value={epVodId}
                        onChange={(e) => setEpVodId(e.target.value)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                      >
                        <option value="">Selecciona una serie...</option>
                        {seriesList.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Temporada
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={epSeason}
                          onChange={(e) => setEpSeason(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Episodio
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={epNumber}
                          onChange={(e) => setEpNumber(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="text-xs font-bold block mb-1">
                          Título *
                        </label>
                        <input
                          required
                          value={epTitle}
                          onChange={(e) => setEpTitle(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold block mb-1">
                        URL del episodio *
                      </label>
                      <input
                        type="url"
                        required
                        value={epStreamUrl}
                        onChange={(e) => setEpStreamUrl(e.target.value)}
                        placeholder="https://..."
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold block mb-1">
                        Sinopsis del episodio
                      </label>
                      <textarea
                        rows={2}
                        value={epSynopsis}
                        onChange={(e) => setEpSynopsis(e.target.value)}
                        className={`w-full p-3 rounded-xl border text-sm outline-none ${inputCls}`}
                      />
                    </div>
                  </>
                )}

                {manualType === "epg" && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          ID de Canal EPG (tvg-id) *
                        </label>
                        <input
                          required
                          value={epgChanId}
                          onChange={(e) => setEpgChanId(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Título del programa *
                        </label>
                        <input
                          required
                          value={epgTitle}
                          onChange={(e) => setEpgTitle(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Hora de inicio *
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={epgStart}
                          onChange={(e) => setEpgStart(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1">
                          Hora de fin *
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={epgEnd}
                          onChange={(e) => setEpgEnd(e.target.value)}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${inputCls}`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold block mb-1">
                        Descripción
                      </label>
                      <textarea
                        rows={2}
                        value={epgDesc}
                        onChange={(e) => setEpgDesc(e.target.value)}
                        className={`w-full p-3 rounded-xl border text-sm outline-none ${inputCls}`}
                      />
                    </div>
                  </>
                )}

                <div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E50914] hover:bg-[#ff1e2d] text-white text-sm font-bold disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    {busy ? "Guardando..." : "Guardar en catálogo"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* SUBTAB C: MANAGE SOURCES & CATALOG */}
          {adminSubTab === "manage" && (
            <div className="space-y-6">
              <div className={`rounded-2xl border p-6 ${cardCls}`}>
                <h2 className="text-lg font-bold mb-4">
                  Fuentes configuradas ({sources.length})
                </h2>
                {sources.length === 0 ? (
                  <p className="text-sm opacity-65">
                    No hay listas o APIs importadas todavía.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {sources.map((src) => (
                      <div
                        key={src.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-white/10 bg-white/5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#E50914]/20 text-[#E50914] text-[10px] font-bold uppercase">
                              {src.sourceType}
                            </span>
                            <h3 className="text-sm font-bold truncate">
                              {src.name}
                            </h3>
                            <span
                              className={`text-[10px] font-bold ${
                                src.isActive
                                  ? "text-emerald-400"
                                  : "text-neutral-400"
                              }`}
                            >
                              {src.isActive ? "• Activa" : "• Pausada"}
                            </span>
                          </div>
                          <div className="text-xs opacity-60 truncate mt-1">
                            {src.itemCount} elementos •{" "}
                            {src.url || "Importación directa"}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {src.url && (
                            <button
                              type="button"
                              onClick={() => handleSourceAction(src.id, "sync")}
                              disabled={busy}
                              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
                              title="Sincronizar desde URL"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSourceAction(src.id, "toggle")}
                            disabled={busy}
                            className={`p-2 rounded-lg text-xs font-bold ${
                              src.isActive
                                ? "bg-emerald-500/20 text-emerald-400"
                                : "bg-white/10 text-neutral-400"
                            }`}
                            title="Activar/Pausar fuente"
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSourceAction(src.id, "delete")}
                            disabled={busy}
                            className="p-2 rounded-lg bg-[#E50914]/15 text-[#E50914] hover:bg-[#E50914] hover:text-white transition-colors"
                            title="Eliminar fuente"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Catalog Inventory */}
              <div className={`rounded-2xl border p-6 ${cardCls}`}>
                <h2 className="text-lg font-bold mb-4">
                  Contenido activo ({channels.length} canales ·{" "}
                  {vodItems.length} VOD)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto salt-scrollbar pr-1">
                  {channels.map((ch) => (
                    <div
                      key={`ch-${ch.id}`}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl border border-white/10 bg-white/5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          [TV] {ch.name}
                        </div>
                        <div className="text-[11px] opacity-60 truncate">
                          {ch.category}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteItem("channel", ch.id)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-[#E50914]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {vodItems.map((v) => (
                    <div
                      key={`vod-${v.id}`}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl border border-white/10 bg-white/5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          [{v.type === "series" ? "SERIE" : "VOD"}] {v.title}
                        </div>
                        <div className="text-[11px] opacity-60 truncate">
                          {v.section} • {v.quality}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(v)}
                          className={`px-2 py-1 rounded text-[10px] font-bold ${
                            v.isFeatured
                              ? "bg-[#E50914] text-white"
                              : "bg-white/10 opacity-70"
                          }`}
                        >
                          Destacar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteItem("vod", v.id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-[#E50914]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
