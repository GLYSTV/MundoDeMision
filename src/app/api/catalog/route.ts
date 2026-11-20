import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  mediaSources,
  channels,
  epgPrograms,
  vodItems,
  episodes,
  favorites,
  watchHistory,
  userSettings,
} from "@/db/schema";
import { desc, asc, gte, lte, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [
      allSources,
      allChannels,
      allVod,
      allEpisodes,
      allFavorites,
      allHistory,
      existingSettings,
    ] = await Promise.all([
      db.select().from(mediaSources).orderBy(desc(mediaSources.createdAt)),
      db.select().from(channels).orderBy(asc(channels.name)),
      db.select().from(vodItems).orderBy(desc(vodItems.createdAt)),
      db
        .select()
        .from(episodes)
        .orderBy(asc(episodes.seasonNumber), asc(episodes.episodeNumber)),
      db.select().from(favorites).orderBy(desc(favorites.createdAt)),
      db.select().from(watchHistory).orderBy(desc(watchHistory.updatedAt)).limit(40),
      db.select().from(userSettings).limit(1),
    ]);

    let settings = existingSettings[0];
    if (!settings) {
      const inserted = await db
        .insert(userSettings)
        .values({
          theme: "dark",
          defaultQuality: "auto",
          autoPlayNext: true,
          showSplash: true,
          compactMode: false,
          controlsTimeoutSec: 4,
          preferredAudioLang: "es",
          preferredSubLang: "es",
        })
        .returning();
      settings = inserted[0];
    }

    const activeSourceIds = new Set(
      allSources.filter((s) => s.isActive).map((s) => s.id)
    );

    const visibleChannels = allChannels.filter(
      (c) => c.isActive && (c.sourceId === null || activeSourceIds.has(c.sourceId))
    );

    const visibleVod = allVod.filter(
      (v) => v.sourceId === null || activeSourceIds.has(v.sourceId)
    );

    const episodesByVod = new Map<number, typeof allEpisodes>();
    for (const ep of allEpisodes) {
      const list = episodesByVod.get(ep.vodId) || [];
      list.push(ep);
      episodesByVod.set(ep.vodId, list);
    }

    const vodWithEpisodes = visibleVod.map((v) => ({
      ...v,
      episodes: episodesByVod.get(v.id) || [],
    }));

    const now = new Date();
    const windowStart = new Date(now.getTime() - 4 * 60 * 60 * 1000);
    const windowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const epgWindow = await db
      .select()
      .from(epgPrograms)
      .where(
        and(
          gte(epgPrograms.endTime, windowStart),
          lte(epgPrograms.startTime, windowEnd)
        )
      )
      .orderBy(asc(epgPrograms.startTime));

    const visibleEpg = epgWindow.filter(
      (p) => p.sourceId === null || activeSourceIds.has(p.sourceId)
    );

    return NextResponse.json({
      sources: allSources,
      channels: visibleChannels,
      vodItems: vodWithEpisodes,
      epgPrograms: visibleEpg,
      favorites: allFavorites,
      watchHistory: allHistory,
      settings,
    });
  } catch (error) {
    console.error("Error loading catalog:", error);
    return NextResponse.json(
      { error: "Error al cargar el catálogo multimedia" },
      { status: 500 }
    );
  }
}
