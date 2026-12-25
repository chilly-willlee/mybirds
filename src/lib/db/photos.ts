import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from ".";
import { lifeListEntries, userPhotos } from "./schema";
import type { PhotoInput, UserPhoto } from "../photos/types";

const BATCH_SIZE = 500;

const ownPhoto = (userId: string, sourceId: string) =>
  and(
    eq(userPhotos.userId, userId),
    eq(userPhotos.source, "macaulay"),
    eq(userPhotos.sourceId, sourceId),
  );

export async function getUserPhotos(userId: string): Promise<UserPhoto[]> {
  const db = getDb();
  const [rows, species] = await Promise.all([
    db.select().from(userPhotos).where(eq(userPhotos.userId, userId)),
    db
      .select({ scientificName: lifeListEntries.scientificName })
      .from(lifeListEntries)
      .where(eq(lifeListEntries.userId, userId)),
  ]);
  const lifeList = new Set(species.map((s) => s.scientificName));

  return rows.map((r) => ({
    sourceId: r.sourceId,
    commonName: r.commonName,
    scientificName: r.scientificName,
    parentScientificName: r.parentScientificName,
    speciesCode: r.speciesCode,
    isOther: r.isOther,
    averageRating: r.averageRating,
    ratingCount: r.ratingCount,
    observedOn: r.observedOn,
    location: r.location,
    checklistId: r.checklistId,
    photographer: r.photographer,
    width: r.width,
    height: r.height,
    hidden: r.hidden,
    isCover: r.isCover,
    onLifeList: lifeList.has(r.parentScientificName),
  }));
}

export async function importPhotos(userId: string, photos: PhotoInput[]): Promise<void> {
  const db = getDb();
  const unique = [...new Map(photos.map((p) => [p.sourceId, p])).values()];

  for (let i = 0; i < unique.length; i += BATCH_SIZE) {
    const rows = unique
      .slice(i, i + BATCH_SIZE)
      .map((p) => ({ ...p, userId, addedBy: "import" as const }));
    await db
      .insert(userPhotos)
      .values(rows)
      .onConflictDoUpdate({
        target: [userPhotos.userId, userPhotos.source, userPhotos.sourceId],
        set: {
          addedBy: sql`excluded.added_by`,
          commonName: sql`excluded.common_name`,
          scientificName: sql`excluded.scientific_name`,
          parentScientificName: sql`excluded.parent_scientific_name`,
          speciesCode: sql`excluded.species_code`,
          isOther: sql`excluded.is_other`,
          averageRating: sql`excluded.average_rating`,
          ratingCount: sql`excluded.rating_count`,
          observedOn: sql`excluded.observed_on`,
          location: sql`excluded.location`,
          checklistId: sql`excluded.checklist_id`,
          photographer: sql`excluded.photographer`,
          width: sql`excluded.width`,
          height: sql`excluded.height`,
          updatedAt: new Date(),
        },
      });
  }
}

export async function addManualPhoto(userId: string, photo: PhotoInput): Promise<boolean> {
  const inserted = await getDb()
    .insert(userPhotos)
    .values({ ...photo, userId, addedBy: "manual" })
    .onConflictDoNothing()
    .returning({ sourceId: userPhotos.sourceId });
  return inserted.length > 0;
}

export async function setPhotoHidden(
  userId: string,
  sourceId: string,
  hidden: boolean,
): Promise<boolean> {
  const updated = await getDb()
    .update(userPhotos)
    .set({ hidden, updatedAt: new Date(), ...(hidden ? { isCover: false } : {}) })
    .where(ownPhoto(userId, sourceId))
    .returning({ sourceId: userPhotos.sourceId });
  return updated.length > 0;
}

export async function setCoverPhoto(userId: string, sourceId: string): Promise<boolean> {
  const db = getDb();
  const [photo] = await db
    .select({ species: userPhotos.parentScientificName, hidden: userPhotos.hidden })
    .from(userPhotos)
    .where(ownPhoto(userId, sourceId));
  if (!photo || photo.hidden) return false;

  await db
    .update(userPhotos)
    .set({ isCover: sql`${userPhotos.sourceId} = ${sourceId}`, updatedAt: new Date() })
    .where(and(eq(userPhotos.userId, userId), eq(userPhotos.parentScientificName, photo.species)));
  return true;
}
