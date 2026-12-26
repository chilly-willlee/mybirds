import { z } from "zod/v4";

export const PhotoInputSchema = z.object({
  sourceId: z.string().regex(/^\d{1,15}$/),
  commonName: z.string().min(1).max(200),
  scientificName: z.string().min(1).max(200),
  parentScientificName: z.string().min(1).max(200),
  speciesCode: z.string().max(20).nullable(),
  isOther: z.boolean(),
  averageRating: z.number().min(0).max(5).nullable(),
  ratingCount: z.number().int().min(0),
  observedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  location: z.string().max(600).nullable(),
  checklistId: z.string().regex(/^S\d+$/).nullable(),
  photographer: z.string().min(1).max(200),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
});

export type PhotoInput = z.infer<typeof PhotoInputSchema>;

// For photos missing from the latest export: auto-hidden, auto-hidden with the notice dismissed, or kept visible by the user.
export type MissingState = "hidden" | "dismissed" | "kept";

export interface UserPhoto extends PhotoInput {
  hidden: boolean;
  missingState: MissingState | null;
  isCover: boolean;
  onLifeList: boolean;
}

export interface PhotoGroup {
  key: string;
  commonName: string;
  photos: UserPhoto[];
}

export interface PhotoParseResult {
  photos: PhotoInput[];
  sourceIds: string[];
  skippedRows: number;
}

export interface MissingPhotosResult {
  missing: number;
  needsConfirmation: boolean;
}

export interface ExamplePhoto {
  source: "inaturalist";
  imageUrl: string;
  pageUrl: string;
  photographer: string;
  license: { name: string; url: string };
}

export type SpeciesPhoto = ExamplePhoto | { source: "own"; photos: UserPhoto[] };
