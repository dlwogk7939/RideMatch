import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

type NominatimResult = {
  display_name: string;
  lat: string;
  lon: string;
};

type GeocodeResult = {
  formattedAddress: string;
  latitude: number;
  longitude: number;
};

const resultCache = new Map<string, GeocodeResult>();
let lastRequestAt = 0;
let requestQueue = Promise.resolve();

function cacheKey(address: string) {
  return createHash("sha256").update(address.toLocaleLowerCase()).digest("hex");
}

async function respectPublicRateLimit() {
  const waitForTurn = async () => {
    const delay = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    lastRequestAt = Date.now();
  };

  requestQueue = requestQueue.then(waitForTurn, waitForTurn);
  await requestQueue;
}

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address")?.trim();
  if (!address || address.length < 3 || address.length > 240) {
    return NextResponse.json({ error: "Enter a valid address." }, { status: 400 });
  }

  const key = cacheKey(address);
  const cached = resultCache.get(key);
  if (cached) return NextResponse.json(cached);

  await respectPublicRateLimit();

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", address);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("addressdetails", "0");
  url.searchParams.set("accept-language", "ko,en");

  try {
    const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": `RideMatch/0.1 (+${origin})`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Address search is temporarily unavailable." }, { status: 502 });
    }

    const [match] = (await response.json()) as NominatimResult[];
    if (!match) {
      return NextResponse.json({ error: "Address not found. Try a more specific address." }, { status: 404 });
    }

    const result = {
      formattedAddress: match.display_name,
      latitude: Number.parseFloat(match.lat),
      longitude: Number.parseFloat(match.lon),
    };
    resultCache.set(key, result);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Could not connect to address search." }, { status: 502 });
  }
}
