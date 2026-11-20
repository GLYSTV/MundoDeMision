import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { vodItems, episodes } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Add episode to existing series
    if (body.action === "add_episode") {
      const vodId = Number(body.vodId);
      const epTitle = String(body.title || "").trim();
      const streamUrl = String(body.streamUrl || "").trim();
      if (!vodId || !epTitle || !streamUrl) {
        return NextResponse.json(
          { error: "Serie, título y URL del episodio son obligatorios" },
          { status: 400 }
        );
      }
      const [createdEp] = await db
        .insert(episodes)
        .values({
          vodId,
          seasonNumber: Number(body.seasonNumber) || 1,
          episodeNumber: Number(body.episodeNumber) || 1,
          title: epTitle,
          synopsis: body.synopsis ? String(body.synopsis).trim() : null,
          durationSeconds: Number(body.durationSeconds) || 0,
          streamUrl,
          thumbnailUrl: body.thumbnailUrl
            ? String(body.thumbnailUrl).trim()
            : null,
        })
        .returning();

      return NextResponse.json({ episode: createdEp });
    }

    const title = String(body.title || "").trim();
    const type = body.type === "series" ? "series" : "movie";
    const streamUrl = body.streamUrl ? String(body.streamUrl).trim() : null;

    if (!title) {
      return NextResponse.json(
        { error: "El título es obligatorio" },
        { status: 400 }
      );
    }

    if (type === "movie" && !streamUrl) {
      return NextResponse.json(
        { error: "La URL de streaming es obligatoria para películas" },
        { status: 400 }
      );
    }

    const section = ["movies", "series", "sports", "kids"].includes(
      body.section
    )
      ? body.section
      : type === "series"
      ? "series"
      : "movies";

    const [createdVod] = await db
      .insert(vodItems)
      .values({
        sourceId: null,
        type,
        section,
        title,
        synopsis: body.synopsis ? String(body.synopsis).trim() : null,
        year: body.year ? Number(body.year) : null,
        genre: body.genre ? String(body.genre).trim() : null,
        quality: body.quality ? String(body.quality).trim() : "HD",
        posterUrl: body.posterUrl ? String(body.posterUrl).trim() : null,
        backdropUrl: body.backdropUrl ? String(body.backdropUrl).trim() : null,
        streamUrl,
        durationSeconds: Number(body.durationSeconds) || 0,
        audioTracks: Array.isArray(body.audioTracks) ? body.audioTracks : [],
        subtitleTracks: Array.isArray(body.subtitleTracks)
          ? body.subtitleTracks
          : [],
        isFeatured: Boolean(body.isFeatured),
      })
      .returning();

    if (
      type === "series" &&
      Array.isArray(body.episodes) &&
      body.episodes.length > 0
    ) {
      await db.insert(episodes).values(
        body.episodes.map(
          (ep: {
            seasonNumber?: number;
            episodeNumber?: number;
            title: string;
            synopsis?: string;
            durationSeconds?: number;
            streamUrl: string;
            thumbnailUrl?: string;
          }) => ({
            vodId: createdVod.id,
            seasonNumber: Number(ep.seasonNumber) || 1,
            episodeNumber: Number(ep.episodeNumber) || 1,
            title: String(ep.title).trim(),
            synopsis: ep.synopsis ? String(ep.synopsis).trim() : null,
            durationSeconds: Number(ep.durationSeconds) || 0,
            streamUrl: String(ep.streamUrl).trim(),
            thumbnailUrl: ep.thumbnailUrl
              ? String(ep.thumbnailUrl).trim()
              : null,
          })
        )
      );
    }

    return NextResponse.json({ vodItem: createdVod });
  } catch (error) {
    console.error("POST /api/vod error:", error);
    return NextResponse.json(
      { error: "Error al crear contenido multimedia" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }

    if (body.action === "view") {
      await db
        .update(vodItems)
        .set({ viewCount: sql`${vodItems.viewCount} + 1` })
        .where(eq(vodItems.id, id));
      return NextResponse.json({ ok: true });
    }

    const [updated] = await db
      .update(vodItems)
      .set({
        isFeatured:
          typeof body.isFeatured === "boolean" ? body.isFeatured : undefined,
        title: body.title ? String(body.title).trim() : undefined,
        synopsis:
          body.synopsis !== undefined
            ? body.synopsis
              ? String(body.synopsis).trim()
              : null
            : undefined,
        quality: body.quality ? String(body.quality).trim() : undefined,
        section: body.section ? String(body.section).trim() : undefined,
      })
      .where(eq(vodItems.id, id))
      .returning();

    return NextResponse.json({ vodItem: updated });
  } catch (error) {
    console.error("PATCH /api/vod error:", error);
    return NextResponse.json(
      { error: "Error al actualizar contenido" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    const episodeId = Number(searchParams.get("episodeId"));

    if (episodeId) {
      await db.delete(episodes).where(eq(episodes.id, episodeId));
      return NextResponse.json({ ok: true });
    }

    if (!id) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }
    await db.delete(vodItems).where(eq(vodItems.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/vod error:", error);
    return NextResponse.json(
      { error: "Error al eliminar contenido" },
      { status: 500 }
    );
  }
}
