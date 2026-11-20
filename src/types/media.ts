export type NavSection =
  | "home"
  | "live"
  | "movies"
  | "series"
  | "sports"
  | "kids"
  | "favorites"
  | "search"
  | "settings";

export interface TrackMetadata {
  label: string;
  lang: string;
  url?: string;
}

export interface MediaSource {
  id: number;
  name: string;
  sourceType: string;
  url: string | null;
  isActive: boolean;
  itemCount: number;
  lastSyncedAt: string | null;
  createdAt: string;
}

export interface Channel {
  id: number;
  sourceId: number | null;
  name: string;
  logoUrl: string | null;
  category: string;
  streamUrl: string;
  epgChannelId: string | null;
  language: string | null;
  quality: string | null;
  isActive: boolean;
  viewCount: number;
  createdAt: string;
}

export interface EpgProgram {
  id: number;
  sourceId: number | null;
  epgChannelId: string;
  title: string;
  description: string | null;
  category: string | null;
  startTime: string;
  endTime: string;
}

export interface Episode {
  id: number;
  vodId: number;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  synopsis: string | null;
  durationSeconds: number;
  streamUrl: string;
  thumbnailUrl: string | null;
  createdAt: string;
}

export interface VodItem {
  id: number;
  sourceId: number | null;
  type: "movie" | "series";
  section: "movies" | "series" | "sports" | "kids";
  title: string;
  synopsis: string | null;
  year: number | null;
  genre: string | null;
  quality: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  streamUrl: string | null;
  durationSeconds: number;
  audioTracks: TrackMetadata[];
  subtitleTracks: TrackMetadata[];
  isFeatured: boolean;
  viewCount: number;
  createdAt: string;
  episodes: Episode[];
}

export interface Favorite {
  id: number;
  itemType: "channel" | "vod";
  itemId: number;
  createdAt: string;
}

export interface WatchHistoryItem {
  id: number;
  itemType: "channel" | "vod" | "episode";
  itemId: number;
  vodId: number | null;
  title: string;
  subtitle: string | null;
  posterUrl: string | null;
  streamUrl: string;
  positionSeconds: number;
  durationSeconds: number;
  updatedAt: string;
}

export interface UserSettings {
  id: number;
  theme: "dark" | "light";
  defaultQuality: string;
  autoPlayNext: boolean;
  showSplash: boolean;
  compactMode: boolean;
  controlsTimeoutSec: number;
  preferredAudioLang: string;
  preferredSubLang: string;
}

export interface PlayerItem {
  itemType: "channel" | "vod" | "episode";
  itemId: number;
  vodId?: number;
  title: string;
  subtitle?: string | null;
  posterUrl?: string | null;
  streamUrl: string;
  isLive: boolean;
  startPositionSeconds?: number;
  durationSeconds?: number;
  audioTracks?: TrackMetadata[];
  subtitleTracks?: TrackMetadata[];
  epgChannelId?: string | null;
  channelObj?: Channel;
  episodeList?: Episode[];
  currentEpisodeId?: number;
}
