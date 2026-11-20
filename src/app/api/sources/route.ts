import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  mediaSources,
  channels,
  vodItems,
  episodes,
  epgPrograms,
} from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { parseM3U, parseJSONCatalog, parseXMLTV } from "@/lib/parsers";

export const dynamic = "force-dynamic";

async function fetchRemoteText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "SALT-PRO/1.0 MediaClient",
      },
    });
    if (!res.ok) {
      throw new Error(`La fuente respondió con estado HTTP ${res.status}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function ingestParsedData(
  sourceId: number,
  sourceType: string,
  rawContent: string,
  targetMode: "auto" | "live" | "movies" | "series"
) {
  let insertedCount = 0;

  if (sourceType === "m3u") {
    const parsed = parseM3U(rawContent, targetMode);
    if (parsed.channels.length > 0) {
      await db.insert(channels).values(
        parsed.channels.map((c) => ({
          sourceId,
          name: c.name,
          logoUrl: c.logoUrl,
          category: c.category,
          streamUrl: c.streamUrl,
          epgChannelId: c.epgChannelId,
          language: c.language,
          quality: c.quality,
          isActive: true,
        }))
      );
      insertedCount += parsed.channels.length;
    }

    for (const v of parsed.vodItems) {
      const [insertedVod] = await db
        .insert(vodItems)
        .values({
          sourceId,
          type: v.type,
          section: v.section,
          title: v.title,
          synopsis: v.synopsis,
          year: v.year,
          genre: v.genre,
          quality: v.quality,
          posterUrl: v.posterUrl,
          backdropUrl: v.backdropUrl,
          streamUrl: v.streamUrl,
          durationSeconds: v.durationSeconds,
          audioTracks: v.audioTracks,
          subtitleTracks: v.subtitleTracks,
          isFeatured: v.isFeatured,
        })
        .returning();

      insertedCount += 1;

      if (v.episodes && v.episodes.length > 0) {
        await db.insert(episodes).values(
          v.episodes.map((ep) => ({
            vodId: insertedVod.id,
            seasonNumber: ep.seasonNumber,
            episodeNumber: ep.episodeNumber,
            title: ep.title,
            synopsis: ep.synopsis,
            durationSeconds: ep.durationSeconds,
            streamUrl: ep.streamUrl,
            thumbnailUrl: ep.thumbnailUrl,
          }))
        );
      }
    }
  } else if (sourceType === "json") {
    const jsonParsed = JSON.parse(rawContent);
    const parsed = parseJSONCatalog(jsonParsed);

    if (parsed.channels.length > 0) {
      await db.insert(channels).values(
        parsed.channels.map((c) => ({
          sourceId,
          name: c.name,
          logoUrl: c.logoUrl,
          category: c.category,
          streamUrl: c.streamUrl,
          epgChannelId: c.epgChannelId,
          language: c.language,
          quality: c.quality,
          isActive: true,
        }))
      );
      insertedCount += parsed.channels.length;
    }

    for (const v of parsed.vodItems) {
      const [insertedVod] = await db
        .insert(vodItems)
        .values({
          sourceId,
          type: v.type,
          section: v.section,
          title: v.title,
          synopsis: v.synopsis,
          year: v.year,
          genre: v.genre,
          quality: v.quality,
          posterUrl: v.posterUrl,
          backdropUrl: v.backdropUrl,
          streamUrl: v.streamUrl,
          durationSeconds: v.durationSeconds,
          audioTracks: v.audioTracks,
          subtitleTracks: v.subtitleTracks,
          isFeatured: v.isFeatured,
        })
        .returning();

      insertedCount += 1;

      if (v.episodes && v.episodes.length > 0) {
        await db.insert(episodes).values(
          v.episodes.map((ep) => ({
            vodId: insertedVod.id,
            seasonNumber: ep.seasonNumber,
            episodeNumber: ep.episodeNumber,
            title: ep.title,
            synopsis: ep.synopsis,
            durationSeconds: ep.durationSeconds,
            streamUrl: ep.streamUrl,
            thumbnailUrl: ep.thumbnailUrl,
          }))
        );
      }
    }

    if (parsed.epgPrograms.length > 0) {
      await db.insert(epgPrograms).values(
        parsed.epgPrograms.map((p) => ({
          sourceId,
          epgChannelId: p.epgChannelId,
          title: p.title,
          description: p.description,
          category: p.category,
          startTime: p.startTime,
          endTime: p.endTime,
        }))
      );
      insertedCount += parsed.epgPrograms.length;
    }
  } else if (sourceType === "epg") {
    let programs = [];
    const trimmed = rawContent.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      const jsonObj = JSON.parse(trimmed);
      const parsed = parseJSONCatalog(
        Array.isArray(jsonObj) ? { epg: jsonObj } : jsonObj
      );
      programs = parsed.epgPrograms;
    } else {
      programs = parseXMLTV(rawContent);
    }

    if (programs.length > 0) {
      await db.insert(epgPrograms).values(
        programs.map((p) => ({
          sourceId,
          epgChannelId: p.epgChannelId,
          title: p.title,
          description: p.description,
          category: p.category,
          startTime: p.startTime,
          endTime: p.endTime,
        }))
      );
      insertedCount += programs.length;
    }
  }

  return insertedCount;
}

export async function GET() {
  try {
    const sources = await db
      .select()
      .from(mediaSources)
      .orderBy(desc(mediaSources.createdAt));
    return NextResponse.json({ sources });
  } catch (error) {
    console.error("GET /api/sources error:", error);
    return NextResponse.json(
      { error: "Error al obtener fuentes" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const sourceType = String(body.sourceType || "m3u").toLowerCase();
    const url = body.url ? String(body.url).trim() : null;
    const rawContent = body.rawContent ? String(body.rawContent) : null;
    const targetMode = (body.targetMode || "auto") as
      | "auto"
      | "live"
      | "movies"
      | "series";

    if (!name) {
      return NextResponse.json(
        { error: "El nombre de la fuente es obligatorio" },
        { status: 400 }
      );
    }

    if (!["m3u", "json", "epg"].includes(sourceType)) {
      return NextResponse.json(
        { error: "Tipo de fuente no compatible" },
        { status: 400 }
      );
    }

    let contentToParse = rawContent || "";
    if (url && !contentToParse) {
      if (!/^https?:\/\//i.test(url)) {
        return NextResponse.json(
          { error: "La URL debe comenzar con http:// o https://" },
          { status: 400 }
        );
      }
      contentToParse = await fetchRemoteText(url);
    }

    if (!contentToParse.trim()) {
      return NextResponse.json(
        { error: "No se proporcionó contenido o URL válida para importar" },
        { status: 400 }
      );
    }

    const [createdSource] = await db
      .insert(mediaSources)
      .values({
        name,
        sourceType,
        url,
        isActive: true,
        itemCount: 0,
        lastSyncedAt: new Date(),
      })
      .returning();

    try {
      const itemCount = await ingestParsedData(
        createdSource.id,
        sourceType,
        contentToParse,
        targetMode
      );

      if (itemCount === 0) {
        await db
          .delete(mediaSources)
          .where(eq(mediaSources.id, createdSource.id));
        return NextResponse.json(
          {
            error:
              "No se encontraron elementos multimedia válidos en la fuente proporcionada.",
          },
          { status: 400 }
        );
      }

      const [updatedSource] = await db
        .update(mediaSources)
        .set({ itemCount, lastSyncedAt: new Date() })
        .where(eq(mediaSources.id, createdSource.id))
        .returning();

      return NextResponse.json({ source: updatedSource, imported: itemCount });
    } catch (parseErr) {
      await db
        .delete(mediaSources)
        .where(eq(mediaSources.id, createdSource.id));
      console.error("Parse/ingest error:", parseErr);
      return NextResponse.json(
        {
          error:
            parseErr instanceof Error
              ? parseErr.message
              : "Error al procesar el formato de la fuente",
        },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("POST /api/sources error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo importar la fuente",
      },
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

    const [existing] = await db
      .select()
      .from(mediaSources)
      .where(eq(mediaSources.id, id));
    if (!existing) {
      return NextResponse.json(
        { error: "Fuente no encontrada" },
        { status: 404 }
      );
    }

    if (body.action === "sync") {
      if (!existing.url) {
        return NextResponse.json(
          { error: "Esta fuente no tiene una URL remota para sincronizar" },
          { status: 400 }
        );
      }
      const raw = await fetchRemoteText(existing.url);
      await db.delete(channels).where(eq(channels.sourceId, id));
      await db.delete(vodItems).where(eq(vodItems.sourceId, id));
      await db.delete(epgPrograms).where(eq(epgPrograms.sourceId, id));

      const itemCount = await ingestParsedData(
        id,
        existing.sourceType,
        raw,
        "auto"
      );

      const [updated] = await db
        .update(mediaSources)
        .set({ itemCount, lastSyncedAt: new Date() })
        .where(eq(mediaSources.id, id))
        .returning();

      return NextResponse.json({ source: updated });
    }

    const isActive =
      typeof body.isActive === "boolean" ? body.isActive : !existing.isActive;
    const [updated] = await db
      .update(mediaSources)
      .set({ isActive })
      .where(eq(mediaSources.id, id))
      .returning();

    return NextResponse.json({ source: updated });
  } catch (error) {
    console.error("PATCH /api/sources error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error al actualizar la fuente",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!id) {
      return NextResponse.json({ error: "ID requerido" }, { status: 400 });
    }

    await db.delete(mediaSources).where(eq(mediaSources.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/sources error:", error);
    return NextResponse.json(
      { error: "Error al eliminar la fuente" },
      { status: 500 }
    );
  }
}
