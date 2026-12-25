import { photoUrl } from "@/lib/photos/photos";
import type { PhotoGroup } from "@/lib/photos/types";

export function PhotoCover({ group, onOpen }: { group: PhotoGroup; onOpen: () => void }) {
  const cover = group.photos[0];
  const count = group.photos.length;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`View ${count} ${count === 1 ? "photo" : "photos"} of ${group.commonName}`}
      className="relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border border-border bg-warm-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-forest"
    >
      <img
        src={photoUrl(cover.sourceId, 320)}
        alt=""
        loading="lazy"
        className="w-full h-full object-cover"
      />
      {count > 1 && (
        <span className="absolute bottom-1 right-1 px-1.5 rounded-full bg-black/65 text-white text-[11px] font-medium">
          {count}
        </span>
      )}
    </button>
  );
}
