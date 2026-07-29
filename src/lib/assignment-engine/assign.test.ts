import { describe, expect, it } from "vitest";
import { assignRides, haversineKm } from ".";
import type { AssignmentParticipant } from "./types";

const destination = { latitude: 39.9697, longitude: -75.187 };
const person = (
  id: string,
  role: AssignmentParticipant["role"],
  latitude: number,
  capacity?: number,
  extra: Partial<AssignmentParticipant> = {},
): AssignmentParticipant => ({
  id,
  name: id,
  role,
  status: "confirmed",
  coordinate: { latitude, longitude: -75.17 },
  vehicleCapacity: capacity,
  ...extra,
});
const options = {
  destination,
  maximumDetourKm: 100,
  allowEitherDrivers: true,
  requireDepartureTimeCompatibility: false,
  fillVehicles: true,
  preserveLocked: true,
};

describe("distance", () => {
  it("calculates Haversine distance and rejects invalid coordinates", () => {
    expect(haversineKm(destination, destination)).toBe(0);
    expect(() => haversineKm({ latitude: 100, longitude: 0 }, destination)).toThrow();
  });
});

describe("assignment engine", () => {
  it("enforces capacity and never duplicates a passenger", () => {
    const result = assignRides([
      person("d1", "driver", 39.95, 2),
      person("p1", "passenger", 39.951),
      person("p2", "passenger", 39.952),
    ], options);
    expect(result.summary.assignedPassengers).toBe(1);
    expect(result.unassigned[0]?.reason).toBe("No available seats");
    expect(new Set(result.rides.flatMap((ride) => ride.passengerIds)).size).toBe(1);
  });

  it("uses multiple drivers", () => {
    const result = assignRides([
      person("d1", "driver", 39.94, 2),
      person("d2", "driver", 39.98, 2),
      person("p1", "passenger", 39.941),
      person("p2", "passenger", 39.981),
    ], options);
    expect(result.summary.driversUsed).toBe(2);
  });

  it("promotes an either participant when seats are insufficient", () => {
    const result = assignRides([
      person("d1", "driver", 39.94, 2),
      person("e1", "either", 39.98, 4),
      person("p1", "passenger", 39.941),
      person("p2", "passenger", 39.981),
    ], options);
    expect(result.promotedDriverIds).toContain("e1");
  });

  it("preserves locked rides", () => {
    const result = assignRides([
      person("d1", "driver", 39.94, 3),
      person("p1", "passenger", 39.941),
    ], { ...options, lockedRides: [{ driverId: "d1", passengerIds: ["p1"] }] });
    expect(result.rides[0]).toMatchObject({ locked: true, passengerIds: ["p1"] });
  });

  it("reports invalid addresses, canceled registrations, time mismatches, and detours", () => {
    const base = [person("d1", "driver", 39.95, 5, { preferredDepartureTime: "08:00" })];
    const invalid = assignRides([...base, person("invalid", "passenger", 39.96, undefined, { coordinate: undefined, status: "invalid-address" })], options);
    expect(invalid.unassigned[0]?.reason).toBe("Address could not be geocoded");
    const canceled = assignRides([...base, person("cancel", "passenger", 39.96, undefined, { status: "canceled" })], options);
    expect(canceled.unassigned[0]?.reason).toBe("Registration canceled");
    const mismatch = assignRides([...base, person("late", "passenger", 39.96, undefined, { preferredDepartureTime: "11:00" })], { ...options, requireDepartureTimeCompatibility: true });
    expect(mismatch.unassigned[0]?.reason).toBe("Departure time mismatch");
    const detour = assignRides([...base, person("far", "passenger", 40.5)], { ...options, maximumDetourKm: 0.1 });
    expect(detour.unassigned[0]?.reason).toBe("Maximum detour exceeded");
  });

  it("is deterministic for identical input", () => {
    const input = [
      person("d2", "driver", 39.98, 3),
      person("p1", "passenger", 39.96),
      person("d1", "driver", 39.94, 3),
      person("p2", "passenger", 39.97),
    ];
    expect(assignRides(input, options)).toEqual(assignRides(input, options));
  });
});
