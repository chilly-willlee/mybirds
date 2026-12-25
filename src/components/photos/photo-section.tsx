import { Card } from "@/components/ui/card";
import { PhotoCover } from "./photo-cover";
import type { PhotoGroup } from "@/lib/photos/types";

interface PhotoSectionProps {
  title: string;
  description: string;
  groups: PhotoGroup[];
  onOpen: (group: PhotoGroup) => void;
}

export function PhotoSection({ title, description, groups, onOpen }: PhotoSectionProps) {
  if (groups.length === 0) return null;
  return (
    <section className="pt-4 space-y-2">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-slate">{description}</p>
      </div>
      {groups.map((group) => (
        <Card key={group.key} className="py-3 flex items-center gap-3">
          <PhotoCover group={group} onOpen={() => onOpen(group)} />
          <p className="font-medium leading-snug">{group.commonName}</p>
        </Card>
      ))}
    </section>
  );
}
