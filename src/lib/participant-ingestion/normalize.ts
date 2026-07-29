import type { NormalizedParticipantInput } from "./types";
import { sanitizeText } from "@/lib/utils";

export function normalizeParticipant(
  input: NormalizedParticipantInput,
): NormalizedParticipantInput {
  return {
    ...input,
    name: sanitizeText(input.name).replace(/\s+/g, " "),
    address: sanitizeText(input.address).replace(/\s+/g, " "),
    email: input.email?.trim().toLowerCase() || undefined,
    phone: input.phone?.replace(/[^\d+() .-]/g, "").trim() || undefined,
    notes: input.notes ? sanitizeText(input.notes) : undefined,
    preferredDepartureTime: input.preferredDepartureTime || undefined,
    vehicleCapacity:
      input.role === "passenger" ? undefined : input.vehicleCapacity,
  };
}
