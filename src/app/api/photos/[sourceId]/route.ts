import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { auth } from "@/lib/auth";
import { setCoverPhoto, setPhotoHidden } from "@/lib/db/photos";
import { checkRateLimit } from "@/lib/rate-limit";

const PatchSchema = z.union([
  z.strictObject({ hidden: z.boolean() }),
  z.strictObject({ isCover: z.literal(true) }),
]);

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ sourceId: string }> },
) {
  const { allowed } = checkRateLimit(request.headers.get("x-forwarded-for") ?? "unknown");
  if (!allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = PatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  const { sourceId } = await params;
  const updated =
    "hidden" in parsed.data
      ? await setPhotoHidden(session.user.id, sourceId, parsed.data.hidden)
      : await setCoverPhoto(session.user.id, sourceId);

  if (!updated) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
