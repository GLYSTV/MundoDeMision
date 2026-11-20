import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { epgPrograms } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const epgChannelId = String(body.epgChannelId || "").trim();
    const title = String(body.title || "").trim();
    const startTime = new Date(body.startTime);
    const endTime = new Date(body.endTime);

    if (
      !epgChannelId ||
      !title ||
      isNaN(startTime.getTime()) ||
      isNaN(endTime.getTime())
    ) {
      return NextResponse.json(
        { error: "ID de canal EPG, título y horarios válidos son obligatorios" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(epgPrograms)
      .values({
        sourceId: null,
        epgChannelId,
        title,
        description: body.description ? String(body.description).trim() : null,
        category: body.category ? String(body.category).trim() : null,
        startTime,
        endTime,
      })
      .returning();

    return NextResponse.json({ program: created });
  } catch (error) {
    console.error("POST /api/epg error:", error);
    return NextResponse.json(
      { error: "Error al crear programa EPG" },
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
    await db.delete(epgPrograms).where(eq(epgPrograms.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/epg error:", error);
    return NextResponse.json(
      { error: "Error al eliminar programa EPG" },
      { status: 500 }
    );
  }
}
