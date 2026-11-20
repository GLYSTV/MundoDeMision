import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { favorites } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const itemType = body.itemType === "channel" ? "channel" : "vod";
    const itemId = Number(body.itemId);

    if (!itemId) {
      return NextResponse.json({ error: "itemId requerido" }, { status: 400 });
    }

    const existing = await db
      .select()
      .from(favorites)
      .where(
        and(eq(favorites.itemType, itemType), eq(favorites.itemId, itemId))
      );

    if (existing.length > 0) {
      await db.delete(favorites).where(eq(favorites.id, existing[0].id));
      return NextResponse.json({ favorited: false });
    }

    const [created] = await db
      .insert(favorites)
      .values({ itemType, itemId })
      .returning();

    return NextResponse.json({ favorited: true, favorite: created });
  } catch (error) {
    console.error("POST /api/favorites error:", error);
    return NextResponse.json(
      { error: "Error al actualizar favoritos" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await db.delete(favorites);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/favorites error:", error);
    return NextResponse.json(
      { error: "Error al limpiar favoritos" },
      { status: 500 }
    );
  }
}
