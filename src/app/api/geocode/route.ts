import { NextRequest, NextResponse } from "next/server";

interface GeocodeResult {
  lat: number;
  lng: number;
}

const NOMINATIM_HEADERS = { "User-Agent": "NewBirds/1.0 (https://github.com/new-birds)" };
const geocodeCache = new Map<string, GeocodeResult>();
const reverseCache = new Map<string, string | null>();

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  if (params.has("lat") && params.has("lng")) {
    return reverseGeocode(Number(params.get("lat")), Number(params.get("lng")));
  }

  const zip = params.get("zip")?.trim();
  if (!zip || !/^\d{5}$/.test(zip)) {
    return NextResponse.json({ error: "Valid 5-digit ZIP code required" }, { status: 400 });
  }

  const cached = geocodeCache.get(zip);
  if (cached) return NextResponse.json(cached);

  try {
    const url = `https://nominatim.openstreetmap.org/search?postalcode=${zip}&countrycodes=us&format=json&limit=1`;
    const resp = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(5000),
    });

    if (!resp.ok) throw new Error("Geocode request failed");

    const data = await resp.json();
    if (!data.length) {
      return NextResponse.json({ error: "ZIP code not found" }, { status: 404 });
    }

    const result: GeocodeResult = {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };

    geocodeCache.set(zip, result);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Geocoding failed" }, { status: 500 });
  }
}

async function reverseGeocode(lat: number, lng: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ error: "Valid lat/lng required" }, { status: 400 });
  }

  const key = `${lat.toFixed(3)}:${lng.toFixed(3)}`;
  if (reverseCache.has(key)) return NextResponse.json({ zip: reverseCache.get(key) });

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=18&addressdetails=1`;
    const resp = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) throw new Error("Reverse geocode request failed");

    const data = await resp.json();
    const match = data?.address?.country_code === "us" ? /^\d{5}/.exec(data.address.postcode ?? "") : null;
    const zip = match ? match[0] : null;

    reverseCache.set(key, zip);
    return NextResponse.json({ zip });
  } catch {
    return NextResponse.json({ error: "Reverse geocoding failed" }, { status: 500 });
  }
}
