import { NextRequest, NextResponse } from "next/server";
import { z } from "zod/v4";
import { getEBirdClient, getCache } from "@/lib/ebird/singleton";
import { getRecentNearbyObservations, getRecentNearbyNotableObservations } from "@/lib/ebird/endpoints/observations";
import { CACHE_TTL, observationsCacheKey, notableCacheKey } from "@/lib/ebird/cache";
import { cachedWithStale, fetchChecklists, isRateLimited } from "@/lib/ebird/fetch-helpers";
import { milesToKm } from "@/lib/geo";
import { checkRateLimit } from "@/lib/rate-limit";
import { scoreObservations } from "@/lib/scoring/rarity";
import { auth } from "@/lib/auth";
import { getLifeList } from "@/lib/db/life-list";
import type { PhotoChecklist } from "@/lib/scoring/types";
import type { EBirdObservation } from "@/lib/ebird/types";

const QuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusMiles: z.coerce.number().min(1).max(25).default(5),
  back: z.coerce.number().min(1).max(30).default(3),
  search: z.string().optional(),
});

const MAX_CHECKLIST_FETCHES = 20;

async function buildChecklistData(
  notableObs: EBirdObservation[],
  client: ReturnType<typeof getEBirdClient>,
  cache: ReturnType<typeof getCache>,
): Promise<{ commentSpecies: Set<string>; mediaSpecies: Set<string>; checklistSpeciesSubIds: Map<string, Map<string, string>>; photoChecklists: Map<string, PhotoChecklist> }> {
  const subIds = Array.from(
    new Set(notableObs.flatMap((o) => (o.subId ? [o.subId] : []))),
  ).slice(0, MAX_CHECKLIST_FETCHES);

  const commentSpecies = new Set<string>();
  const mediaSpecies = new Set<string>();
  const photoChecklists = new Map<string, PhotoChecklist>();
  // Maps speciesCode → (subId → obsDt) for every species found in fetched checklists.
  // Allows non-notable species to inherit subIds from checklists they share with notable species.
  const checklistSpeciesSubIds = new Map<string, Map<string, string>>();

  const checklists = await fetchChecklists(client, cache, subIds);
  for (const [subId, checklist] of checklists) {
    for (const obs of checklist.obs) {
      if (obs.comments) commentSpecies.add(obs.speciesCode);
      if (obs.mediaCounts && Object.values(obs.mediaCounts).some((n) => n > 0)) {
        mediaSpecies.add(obs.speciesCode);
      }
      const photoCount = obs.mediaCounts?.P ?? 0;
      const current = photoChecklists.get(obs.speciesCode);
      if (photoCount > 0 && (!current || checklist.obsDt > current.obsDt)) {
        photoChecklists.set(obs.speciesCode, { subId, obsDt: checklist.obsDt, count: photoCount });
      }
      const subIdMap = checklistSpeciesSubIds.get(obs.speciesCode) ?? new Map<string, string>();
      subIdMap.set(subId, checklist.obsDt);
      checklistSpeciesSubIds.set(obs.speciesCode, subIdMap);
    }
  }

  return { commentSpecies, mediaSpecies, checklistSpeciesSubIds, photoChecklists };
}

export async function GET(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  const { allowed, remaining } = checkRateLimit(ip);
  if (!allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const params = Object.fromEntries(request.nextUrl.searchParams);
  const parsed = QuerySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid parameters", details: parsed.error.issues },
      { status: 400 },
    );
  }

  const { lat, lng, radiusMiles, back, search } = parsed.data;
  const distKm = Math.round(milesToKm(radiusMiles));
  const client = getEBirdClient();
  const cache = getCache();

  const [recentRes, notableRes] = await Promise.allSettled([
    cachedWithStale(cache, observationsCacheKey(lat, lng, distKm, back), CACHE_TTL.observations, () =>
      getRecentNearbyObservations(client, { lat, lng, dist: distKm, back, includeProvisional: true }),
    ),
    cachedWithStale(cache, notableCacheKey(lat, lng, distKm, back), CACHE_TTL.notable, () =>
      getRecentNearbyNotableObservations(client, { lat, lng, dist: distKm, back, includeProvisional: true }),
    ),
  ]);

  if (recentRes.status === "rejected") {
    if (isRateLimited(recentRes.reason)) {
      return NextResponse.json(
        { error: "eBird is limiting requests right now. Please try again in a few minutes.", code: "rate_limited" },
        { status: 503, headers: { "Retry-After": "300" } },
      );
    }
    throw recentRes.reason;
  }
  const recentObs = recentRes.value;
  const notableObs = notableRes.status === "fulfilled" ? notableRes.value : [];

  const [session, { commentSpecies, mediaSpecies, checklistSpeciesSubIds, photoChecklists }] = await Promise.all([
    auth(),
    buildChecklistData(notableObs, client, cache),
  ]);

  const lifeList = session?.user?.id ? await getLifeList(session.user.id) : undefined;

  const scored = scoreObservations({
    recentObs,
    notableObs,
    lifeList: lifeList?.length ? lifeList : undefined,
    commentSpecies,
    mediaSpecies,
    checklistSpeciesSubIds,
    userLat: lat,
    userLng: lng,
    back,
  }).map((bird) => ({ ...bird, photoChecklist: photoChecklists.get(bird.speciesCode) }));

  const results = search
    ? scored.filter((b) => {
        const q = search.toLowerCase();
        return b.comName.toLowerCase().includes(q) || b.sciName.toLowerCase().includes(q);
      })
    : scored;

  return NextResponse.json(results, {
    headers: { "X-RateLimit-Remaining": String(remaining) },
  });
}
