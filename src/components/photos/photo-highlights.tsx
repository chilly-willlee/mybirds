import { getUserPhotos } from "@/lib/db/photos";
import { pickHighlights } from "@/lib/photos/photos";
import { PhotoCarousel } from "./photo-carousel";

export async function PhotoHighlights({ userId }: { userId: string }) {
  const photos = await getUserPhotos(userId).catch((e) => {
    console.error("Failed to load photo highlights", e);
    return [];
  });
  const picks = pickHighlights(photos);
  if (picks.length === 0) return null;

  const species = new Set(picks.map((p) => p.parentScientificName));
  return (
    <PhotoCarousel
      pickIds={picks.map((p) => p.sourceId)}
      initialPhotos={photos.filter((p) => !p.hidden && species.has(p.parentScientificName))}
    />
  );
}
