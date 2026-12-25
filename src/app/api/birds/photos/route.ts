import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { auth } from "@/lib/auth";
import { getUserPhotos } from "@/lib/db/photos";
import { findGroup, groupPhotos } from "@/lib/photos/photos";
import { getSpeciesPhotos, toSpeciesName } from "@/lib/photos/species-photos";
import type { SpeciesPhoto, UserPhoto } from "@/lib/photos/types";
import { checkRateLimit } from "@/lib/rate-limit";

const SpeciesSchema = z.array(z.string().min(1).max(100)).min(1).max(20);

export async function GET(request: NextRequest) {
  const { allowed } = checkRateLimit(request.headers.get("x-forwarded-for") ?? "unknown");
  if (!allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const parsed = SpeciesSchema.safeParse(request.nextUrl.searchParams.get("species")?.split("|"));
  if (!parsed.success) {
    return NextResponse.json({ error: "Between 1 and 20 species required" }, { status: 400 });
  }

  const session = await auth();
  const userPhotos: UserPhoto[] = session?.user?.id
    ? await getUserPhotos(session.user.id).catch((e) => {
        console.error("Failed to load the user's photos", e);
        return [];
      })
    : [];
  const groups = groupPhotos(userPhotos);

  const photos: Record<string, SpeciesPhoto> = {};
  const lookups = new Map<string, string>();
  for (const sciName of parsed.data) {
    const species = toSpeciesName(sciName);
    const own = findGroup(groups, species ?? sciName)?.photos;
    if (own) {
      photos[sciName] = { source: "own", photos: own };
    } else if (species) {
      lookups.set(sciName, species);
    }
  }

  const found = await getSpeciesPhotos([...lookups.values()]);
  for (const [sciName, species] of lookups) {
    const photo = found.get(species);
    if (photo) photos[sciName] = photo;
  }

  return NextResponse.json({ photos }, { headers: { "Cache-Control": "private, no-store" } });
}
