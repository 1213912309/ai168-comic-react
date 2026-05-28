import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { modelConfigs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getUserIdFromRequest } from "@/lib/get-user-id";

const DEFAULT_USER_ID = "local-dev-user";

/** GET /api/settings/models — load model config */
export async function GET(request: Request) {
  const userId = getUserIdFromRequest(request) || DEFAULT_USER_ID;
  const [config] = await db
    .select()
    .from(modelConfigs)
    .where(eq(modelConfigs.userId, userId));

  if (!config) return NextResponse.json({ providers: [], defaultTextModel: null, defaultImageModel: null, defaultVideoModel: null });

  return NextResponse.json({
    providers: config.providers,
    defaultTextModel: config.defaultTextModel ? JSON.parse(config.defaultTextModel) : null,
    defaultImageModel: config.defaultImageModel ? JSON.parse(config.defaultImageModel) : null,
    defaultVideoModel: config.defaultVideoModel ? JSON.parse(config.defaultVideoModel) : null,
  });
}

/** PUT /api/settings/models — save model config */
export async function PUT(request: Request) {
  const userId = getUserIdFromRequest(request) || DEFAULT_USER_ID;
  const body = await request.json();
  const { providers, defaultTextModel, defaultImageModel, defaultVideoModel } = body;

  const [existing] = await db
    .select()
    .from(modelConfigs)
    .where(eq(modelConfigs.userId, userId));

  const payload = {
    providers,
    defaultTextModel: defaultTextModel ? JSON.stringify(defaultTextModel) : null,
    defaultImageModel: defaultImageModel ? JSON.stringify(defaultImageModel) : null,
    defaultVideoModel: defaultVideoModel ? JSON.stringify(defaultVideoModel) : null,
  };

  if (existing) {
    await db
      .update(modelConfigs)
      .set({ ...payload, updatedAt: new Date() })
      .where(eq(modelConfigs.userId, userId));
  } else {
    await db.insert(modelConfigs).values({
      id: `mc-${Date.now()}`,
      userId,
      ...payload,
    });
  }

  return NextResponse.json({ ok: true });
}
