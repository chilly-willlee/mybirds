import { getUserPhotos } from "@/lib/db/photos";
import { pickHighlights } from "@/lib/photos/photos";
import { PhotoStrip } from "./photo-strip";

export async function PhotoHighlights({ userId }: { userId: string }) {
  const photos = await getUserPhotos(userId).catch((e) => {
    console.error("Failed to load photo highlights", e);
    return [];
  });
  const species = new Set(pickHighlights(photos).map((p) => p.parentScientificName));
  if (species.size === 0) return null;

  return (
    <PhotoStrip
      initialPhotos={photos.filter((p) => !p.hidden && species.has(p.parentScientificName))}
    />
  );
}
