import "server-only";
import { GoogleGeocodingProvider } from "./google";
import { MockGeocodingProvider } from "./mock";

export function getGeocodingProvider() {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  return process.env.USE_MOCK_MAPS !== "false" || !key
    ? new MockGeocodingProvider()
    : new GoogleGeocodingProvider(key);
}
