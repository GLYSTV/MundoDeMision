import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { channels } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const streamUrl = String(body.streamUrl || "").trim();

    if (!name || !streamUrl) {
      return NextResponse.json(
        { error: "El nombre del canal y la URL de streaming son obligatorios" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(channels)
      .values({
        sourceId: null,
        name,
        logoUrl: body.logoUrl ? String(body.logoUrl).trim() : null,
        category: body.category
          ? String(body.category).trim()
          : "Entretenimiento",
        streamUrl,
        epgChannelId: body.epgChannelId
          ? String(body.epgChannelId).trim()
          : null,
        language: body.language ? String(body.language).trim() : "es",
        quality: body.quality ? String(body.quality).trim() : "HD",
        isActive: true,
      })
      .returning();

    return NextResponse.json({ channel: created });
  } catch (error) {
    console.error("POST /api/channels error:", error);
    return NextResponse.json(
      { error: "Error al crear el canal" },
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
        .update(channels)
        .set({ viewCount: sql`${channels.viewCount} + 1` })
        .where(eq(channels.id, id));
      return NextResponse.json({ ok: true });
    }

    const [updated] = await db
      .update(channels)
      .set({
        name: body.name ? String(body.name).trim() : undefined,
        logoUrl:
          body.logoUrl !== undefined
            ? body.logoUrl
              ? String(body.logoUrl).trim()
              : null
            : undefined,
        category: body.category ? String(body.category).trim() : undefined,
        streamUrl: body.streamUrl ? String(body.streamUrl).trim() : undefined,
        epgChannelId:
          body.epgChannelId !== undefined
            ? body.epgChannelId
              ? String(body.epgChannelId).trim()
              : null
            : undefined,
        quality: body.quality ? String(body.quality).trim() : undefined,
        isActive:
          typeof body.isActive === "boolean" ? body.isActive : undefined,
      })
      .where(eq(channels.id, id))
      .returning();

    return NextResponse.json({ channel: updated });
  } catch (error) {
    console.error("PATCH /api/channels error:", error);
    return NextResponse.json(
      { error: "Error al actualizar canal" },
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
    await db.delete(channels).where(eq(channels.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/channels error:", error);
    return NextResponse.json(
      { error: "Error al eliminar canal" },
      { status: 500 }
    );
  }
}
