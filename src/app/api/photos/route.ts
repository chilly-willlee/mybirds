import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { auth } from "@/lib/auth";
import {
  addManualPhoto,
  dismissMissingPhotos,
  getUserPhotos,
  hideMissingPhotos,
  importPhotos,
} from "@/lib/db/photos";
import { PhotoInputSchema } from "@/lib/photos/types";
import { checkRateLimit } from "@/lib/rate-limit";

const PostSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("import"), photos: z.array(PhotoInputSchema).min(1).max(1000) }),
  z.object({ type: z.literal("manual"), photo: PhotoInputSchema }),
  z.object({
    type: z.literal("hide-missing"),
    sourceIds: z.array(PhotoInputSchema.shape.sourceId).min(1).max(50_000),
    fileRows: z.number().int().positive(),
    confirmed: z.boolean(),
  }),
  z.object({ type: z.literal("dismiss-missing") }),
]);

export async function GET(request: NextRequest) {
  const { allowed } = checkRateLimit(request.headers.get("x-forwarded-for") ?? "unknown");
  if (!allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  return NextResponse.json({ photos: await getUserPhotos(session.user.id) });
}

export async function POST(request: NextRequest) {
  const { allowed } = checkRateLimit(request.headers.get("x-forwarded-for") ?? "unknown");
  if (!allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = PostSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid photo data" }, { status: 400 });
  }

  if (parsed.data.type === "import") {
    await importPhotos(session.user.id, parsed.data.photos);
    return NextResponse.json({ imported: parsed.data.photos.length });
  }

  if (parsed.data.type === "hide-missing") {
    return NextResponse.json(await hideMissingPhotos(session.user.id, parsed.data));
  }

  if (parsed.data.type === "dismiss-missing") {
    await dismissMissingPhotos(session.user.id);
    return NextResponse.json({ ok: true });
  }

  const added = await addManualPhoto(session.user.id, parsed.data.photo);
  if (!added) {
    return NextResponse.json({ error: "You already have this photo." }, { status: 409 });
  }
  return NextResponse.json({ imported: 1 });
}
