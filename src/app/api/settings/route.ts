import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db.select().from(userSettings).limit(1);
    if (rows.length > 0) {
      return NextResponse.json({ settings: rows[0] });
    }
    const [created] = await db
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
    return NextResponse.json({ settings: created });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json(
      { error: "Error al cargar configuración" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const rows = await db.select().from(userSettings).limit(1);
    let targetId = rows[0]?.id;

    if (!targetId) {
      const [created] = await db.insert(userSettings).values({}).returning();
      targetId = created.id;
    }

    const [updated] = await db
      .update(userSettings)
      .set({
        theme:
          body.theme === "light" || body.theme === "dark"
            ? body.theme
            : undefined,
        defaultQuality: body.defaultQuality
          ? String(body.defaultQuality)
          : undefined,
        autoPlayNext:
          typeof body.autoPlayNext === "boolean" ? body.autoPlayNext : undefined,
        showSplash:
          typeof body.showSplash === "boolean" ? body.showSplash : undefined,
        compactMode:
          typeof body.compactMode === "boolean" ? body.compactMode : undefined,
        controlsTimeoutSec:
          typeof body.controlsTimeoutSec === "number"
            ? Math.min(15, Math.max(2, body.controlsTimeoutSec))
            : undefined,
        preferredAudioLang: body.preferredAudioLang
          ? String(body.preferredAudioLang)
          : undefined,
        preferredSubLang: body.preferredSubLang
          ? String(body.preferredSubLang)
          : undefined,
        updatedAt: new Date(),
      })
      .where(eq(userSettings.id, targetId))
      .returning();

    return NextResponse.json({ settings: updated });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json(
      { error: "Error al guardar configuración" },
      { status: 500 }
    );
  }
}
