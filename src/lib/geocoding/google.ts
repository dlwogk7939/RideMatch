import "server-only";
import type { GeocodingProvider, GeocodingResult } from "./types";

type GoogleGeocodingResponse = {
  status: string;
  results?: Array<{
    formatted_address: string;
    geometry: { location: { lat: number; lng: number } };
  }>;
};

export class GoogleGeocodingProvider implements GeocodingProvider {
  constructor(private readonly apiKey: string) {}

  async geocode(address: string): Promise<GeocodingResult> {
    const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
    url.searchParams.set("address", address);
    url.searchParams.set("key", this.apiKey);
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error("Geocoding provider unavailable.");
    const data = (await response.json()) as GoogleGeocodingResponse;
    const match = data.results?.[0];
    if (data.status !== "OK" || !match) throw new Error("Address not found.");
    return {
      formattedAddress: match.formatted_address,
      latitude: match.geometry.location.lat,
      longitude: match.geometry.location.lng,
      provider: "google",
    };
  }
}
