import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    housenumber?: string;
    street?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
};

type AddressSuggestion = {
  label: string;
  latitude: number;
  longitude: number;
};

const searchCache = new Map<string, AddressSuggestion[]>();

function cacheKey(query: string) {
  return createHash("sha256").update(query.toLowerCase()).digest("hex");
}

function formatAddress(properties: PhotonFeature["properties"]) {
  const streetAddress = [properties.housenumber, properties.street].filter(Boolean).join(" ");
  return [
    properties.name,
    streetAddress,
    properties.city,
    properties.state,
    properties.postcode,
    properties.country,
  ].filter((part, index, parts) => part && parts.indexOf(part) === index).join(", ");
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query || query.length < 3 || query.length > 160) {
    return NextResponse.json({ suggestions: [] });
  }

  const key = cacheKey(query);
  const cached = searchCache.get(key);
  if (cached) return NextResponse.json({ suggestions: cached });

  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "5");
  url.searchParams.set("lang", "en");

  try {
    const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": `RideMatch/0.1 (+${origin})`,
      },
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Photon unavailable");

    const data = (await response.json()) as { features?: PhotonFeature[] };
    const suggestions = (data.features ?? []).flatMap((feature) => {
      const [longitude, latitude] = feature.geometry.coordinates;
      const label = formatAddress(feature.properties);
      return label && Number.isFinite(latitude) && Number.isFinite(longitude)
        ? [{ label, latitude, longitude }]
        : [];
    });

    searchCache.set(key, suggestions);
    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json(
      { error: "Address suggestions are temporarily unavailable.", suggestions: [] },
      { status: 502 },
    );
  }
}
