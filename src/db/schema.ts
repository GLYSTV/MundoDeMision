import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export interface TrackMetadata {
  label: string;
  lang: string;
  url?: string;
}

export const mediaSources = pgTable("media_sources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sourceType: text("source_type").notNull(), // 'm3u' | 'json' | 'epg' | 'manual'
  url: text("url"),
  isActive: boolean("is_active").notNull().default(true),
  itemCount: integer("item_count").notNull().default(0),
  lastSyncedAt: timestamp("last_synced_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const channels = pgTable("channels", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => mediaSources.id, {
    onDelete: "cascade",
  }),
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  category: text("category").notNull().default("Entretenimiento"),
  streamUrl: text("stream_url").notNull(),
  epgChannelId: text("epg_channel_id"),
  language: text("language").default("es"),
  quality: text("quality").default("HD"),
  isActive: boolean("is_active").notNull().default(true),
  viewCount: integer("view_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const epgPrograms = pgTable("epg_programs", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => mediaSources.id, {
    onDelete: "cascade",
  }),
  epgChannelId: text("epg_channel_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
});

export const vodItems = pgTable("vod_items", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => mediaSources.id, {
    onDelete: "cascade",
  }),
  type: text("type").notNull(), // 'movie' | 'series'
  section: text("section").notNull().default("movies"), // 'movies' | 'series' | 'sports' | 'kids'
  title: text("title").notNull(),
  synopsis: text("synopsis"),
  year: integer("year"),
  genre: text("genre"),
  quality: text("quality").default("HD"),
  posterUrl: text("poster_url"),
  backdropUrl: text("backdrop_url"),
  streamUrl: text("stream_url"),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  audioTracks: jsonb("audio_tracks").$type<TrackMetadata[]>().default([]),
  subtitleTracks: jsonb("subtitle_tracks").$type<TrackMetadata[]>().default([]),
  isFeatured: boolean("is_featured").notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const episodes = pgTable("episodes", {
  id: serial("id").primaryKey(),
  vodId: integer("vod_id")
    .notNull()
    .references(() => vodItems.id, { onDelete: "cascade" }),
  seasonNumber: integer("season_number").notNull().default(1),
  episodeNumber: integer("episode_number").notNull().default(1),
  title: text("title").notNull(),
  synopsis: text("synopsis"),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  streamUrl: text("stream_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const favorites = pgTable("favorites", {
  id: serial("id").primaryKey(),
  itemType: text("item_type").notNull(), // 'channel' | 'vod'
  itemId: integer("item_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const watchHistory = pgTable("watch_history", {
  id: serial("id").primaryKey(),
  itemType: text("item_type").notNull(), // 'channel' | 'vod' | 'episode'
  itemId: integer("item_id").notNull(),
  vodId: integer("vod_id"),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  posterUrl: text("poster_url"),
  streamUrl: text("stream_url").notNull(),
  positionSeconds: integer("position_seconds").notNull().default(0),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const userSettings = pgTable("user_settings", {
  id: serial("id").primaryKey(),
  theme: text("theme").notNull().default("dark"), // 'dark' | 'light'
  defaultQuality: text("default_quality").notNull().default("auto"),
  autoPlayNext: boolean("auto_play_next").notNull().default(true),
  showSplash: boolean("show_splash").notNull().default(true),
  compactMode: boolean("compact_mode").notNull().default(false),
  controlsTimeoutSec: integer("controls_timeout_sec").notNull().default(4),
  preferredAudioLang: text("preferred_audio_lang").notNull().default("es"),
  preferredSubLang: text("preferred_sub_lang").notNull().default("es"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
