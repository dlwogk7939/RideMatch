import { createHash } from "node:crypto";
import type { GeocodingProvider } from "./types";

export class MockGeocodingProvider implements GeocodingProvider {
  async geocode(address: string) {
    if (/invalid|unknown|nowhere/i.test(address)) {
      throw new Error("Address could not be geocoded.");
    }
    const digest = createHash("sha256").update(address.toLowerCase()).digest();
    const latitude = 39.95 + (digest.readUInt16BE(0) / 65535 - 0.5) * 0.32;
    const longitude = -75.16 + (digest.readUInt16BE(2) / 65535 - 0.5) * 0.32;
    return {
      formattedAddress: address.trim(),
      latitude,
      longitude,
      provider: "mock",
    };
  }
}
