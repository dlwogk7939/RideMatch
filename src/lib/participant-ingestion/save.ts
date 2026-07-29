import "server-only";
import { InputSource, ParticipantRole } from "@prisma/client";
import { db } from "@/lib/db";
import { getGeocodingProvider } from "@/lib/geocoding";
import { normalizeParticipant } from "./normalize";
import type { NormalizedParticipantInput } from "./types";

const sourceMap: Record<NormalizedParticipantInput["source"], InputSource> = {
  manual: "MANUAL",
  "registration-form": "REGISTRATION_FORM",
  "google-sheets": "GOOGLE_SHEETS",
  excel: "EXCEL",
  csv: "CSV",
};

export async function saveParticipant(
  eventId: string,
  rawInput: NormalizedParticipantInput,
) {
  const input = normalizeParticipant(rawInput);
  let location:
    | { formattedAddress: string; latitude: number; longitude: number; provider: string }
    | undefined;
  try {
    location = await getGeocodingProvider().geocode(input.address);
  } catch {
    location = undefined;
  }

  return db.participant.create({
    data: {
      eventId,
      name: input.name,
      email: input.email,
      phone: input.phone,
      originalAddress: input.address,
      formattedAddress: location?.formattedAddress,
      latitude: location?.latitude,
      longitude: location?.longitude,
      role: input.role.toUpperCase() as ParticipantRole,
      vehicleCapacity: input.vehicleCapacity,
      preferredDepartureTime: input.preferredDepartureTime,
      notes: input.notes,
      status: location ? "PENDING" : "INVALID_ADDRESS",
      inputSource: sourceMap[input.source],
      sourceRowId: input.sourceRowId,
      geocodingStatus: location ? "SUCCESSFUL" : "FAILED",
      geocodingProvider: location?.provider,
      lastGeocodedAt: new Date(),
    },
  });
}
