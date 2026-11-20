import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { watchHistory } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const itemType = ["channel", "vod", "episode"].includes(body.itemType)
      ? body.itemType
      : "vod";
    const itemId = Number(body.itemId);
    const title = String(body.title || "").trim();
    const streamUrl = String(body.streamUrl || "").trim();

    if (!itemId || !title || !streamUrl) {
      return NextResponse.json(
        { error: "Datos de reproducción incompletos" },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(watchHistory)
      .where(
        and(
          eq(watchHistory.itemType, itemType),
          eq(watchHistory.itemId, itemId)
        )
      );

    const positionSeconds = Math.max(0, Math.floor(Number(body.positionSeconds) || 0));
    const durationSeconds = Math.max(0, Math.floor(Number(body.durationSeconds) || 0));

    if (existing.length > 0) {
      const [updated] = await db
        .update(watchHistory)
        .set({
          vodId: body.vodId ? Number(body.vodId) : existing[0].vodId,
          title,
          subtitle: body.subtitle ? String(body.subtitle) : null,
          posterUrl: body.posterUrl ? String(body.posterUrl) : null,
          streamUrl,
          positionSeconds,
          durationSeconds,
          updatedAt: new Date(),
        })
        .where(eq(watchHistory.id, existing[0].id))
        .returning();

      return NextResponse.json({ historyItem: updated });
    }

    const [created] = await db
      .insert(watchHistory)
      .values({
        itemType,
        itemId,
        vodId: body.vodId ? Number(body.vodId) : null,
        title,
        subtitle: body.subtitle ? String(body.subtitle) : null,
        posterUrl: body.posterUrl ? String(body.posterUrl) : null,
        streamUrl,
        positionSeconds,
        durationSeconds,
      })
      .returning();

    return NextResponse.json({ historyItem: created });
  } catch (error) {
    console.error("POST /api/history error:", error);
    return NextResponse.json(
      { error: "Error al guardar historial" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (id) {
      await db.delete(watchHistory).where(eq(watchHistory.id, id));
    } else {
      await db.delete(watchHistory);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/history error:", error);
    return NextResponse.json(
      { error: "Error al limpiar historial" },
      { status: 500 }
    );
  }
}
