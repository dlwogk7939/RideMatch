import { describe, expect, it } from "vitest";
import { normalizeParticipant } from "./normalize";
import { participantSchema, registrationSchema } from "@/lib/validation";

describe("participant ingestion", () => {
  it("normalizes manual participant fields", () => {
    expect(
      normalizeParticipant({
        name: "  Maya   Chen ",
        email: " MAYA@Example.COM ",
        phone: "215-555-0100<script>",
        address: " 1200   Market St ",
        role: "driver",
        vehicleCapacity: 5,
        source: "manual",
      }),
    ).toMatchObject({
      name: "Maya Chen",
      email: "maya@example.com",
      address: "1200 Market St",
      vehicleCapacity: 5,
    });
  });

  it("requires vehicle capacity for a driver", () => {
    const result = participantSchema.safeParse({
      name: "Maya Chen",
      email: "",
      address: "1200 Market St",
      role: "driver",
    });
    expect(result.success).toBe(false);
  });

  it("validates public registration independently", () => {
    expect(
      registrationSchema.safeParse({
        name: "Avery Brooks",
        email: "avery@example.test",
        address: "1500 Locust St",
        canDrive: false,
      }).success,
    ).toBe(true);
  });
});
