import { haversineKm, insertionCostKm, isValidCoordinate, routeDistanceKm } from "./distance";
import type {
  AssignedRide,
  AssignmentOptions,
  AssignmentParticipant,
  AssignmentResult,
  UnassignedReason,
} from "./types";

const timeMinutes = (value?: string) => {
  if (!value) return undefined;
  const [hours, minutes] = value.split(":").map(Number);
  return Number.isFinite(hours) && Number.isFinite(minutes)
    ? hours * 60 + minutes
    : undefined;
};

function timesCompatible(a?: string, b?: string) {
  const first = timeMinutes(a);
  const second = timeMinutes(b);
  return first === undefined || second === undefined || Math.abs(first - second) <= 30;
}

export function assignRides(
  participants: AssignmentParticipant[],
  options: AssignmentOptions,
): AssignmentResult {
  if (!isValidCoordinate(options.destination)) {
    throw new Error("Invalid destination coordinates.");
  }
  const people = [...participants].sort((a, b) => a.id.localeCompare(b.id));
  const byId = new Map(people.map((person) => [person.id, person]));
  const unassigned: AssignmentResult["unassigned"] = [];
  const ineligible = new Set<string>();

  for (const person of people) {
    let reason: UnassignedReason | undefined;
    if (person.status === "canceled") reason = "Registration canceled";
    else if (person.status === "invalid-address" || !isValidCoordinate(person.coordinate)) {
      reason = "Address could not be geocoded";
    } else if (person.status !== "confirmed" && person.status !== "assigned") {
      reason = "Participant not confirmed";
    }
    if (reason) {
      ineligible.add(person.id);
      if (person.role !== "driver") unassigned.push({ participantId: person.id, reason });
    }
  }

  let drivers = people.filter(
    (person) =>
      person.role === "driver" &&
      !ineligible.has(person.id) &&
      (person.vehicleCapacity ?? 0) >= 2,
  );
  const passengers = people.filter(
    (person) => person.role !== "driver" && !ineligible.has(person.id),
  );
  const promotedDriverIds: string[] = [];
  const initialSeats = drivers.reduce(
    (sum, driver) => sum + Math.max(0, (driver.vehicleCapacity ?? 1) - 1),
    0,
  );

  if (options.allowEitherDrivers && initialSeats < passengers.length) {
    const candidates = passengers
      .filter((person) => person.role === "either" && (person.vehicleCapacity ?? 0) >= 2)
      .sort((a, b) => {
        const seatDifference = (b.vehicleCapacity ?? 0) - (a.vehicleCapacity ?? 0);
        return seatDifference || a.id.localeCompare(b.id);
      });
    let seats = initialSeats;
    for (const candidate of candidates) {
      if (seats >= passengers.length - promotedDriverIds.length) break;
      drivers.push(candidate);
      promotedDriverIds.push(candidate.id);
      seats += Math.max(0, (candidate.vehicleCapacity ?? 1) - 1);
    }
  }

  drivers = drivers.sort((a, b) => a.id.localeCompare(b.id));
  const driverIds = new Set(drivers.map((driver) => driver.id));
  const rides = new Map<string, AssignedRide>(
    drivers.map((driver) => [
      driver.id,
      {
        driverId: driver.id,
        passengerIds: [],
        pickupOrder: [],
        estimatedDistanceKm: haversineKm(driver.coordinate!, options.destination),
        locked: false,
        explanations: [],
      },
    ]),
  );
  const assignedIds = new Set<string>();

  if (options.preserveLocked) {
    for (const locked of options.lockedRides ?? []) {
      const ride = rides.get(locked.driverId);
      const driver = byId.get(locked.driverId);
      if (!ride || !driver) continue;
      for (const passengerId of locked.passengerIds) {
        const passenger = byId.get(passengerId);
        if (
          !passenger ||
          ineligible.has(passengerId) ||
          driverIds.has(passengerId) ||
          assignedIds.has(passengerId) ||
          ride.passengerIds.length >= (driver.vehicleCapacity ?? 1) - 1
        ) continue;
        ride.passengerIds.push(passengerId);
        ride.pickupOrder.push(passengerId);
        assignedIds.add(passengerId);
      }
      ride.locked = true;
    }
  }

  const eligiblePassengers = passengers
    .filter((person) => !driverIds.has(person.id) && !assignedIds.has(person.id))
    .sort((a, b) => {
      const nearest = (person: AssignmentParticipant) =>
        Math.min(
          ...drivers.map((driver) => haversineKm(person.coordinate!, driver.coordinate!)),
        );
      const difficulty = nearest(b) - nearest(a);
      return difficulty || a.id.localeCompare(b.id);
    });

  for (const passenger of eligiblePassengers) {
    const candidates = drivers
      .map((driver) => {
        const ride = rides.get(driver.id)!;
        if (ride.locked) return null;
        const capacity = (driver.vehicleCapacity ?? 1) - 1;
        if (ride.passengerIds.length >= capacity) return null;
        if (
          options.requireDepartureTimeCompatibility &&
          !timesCompatible(driver.preferredDepartureTime, passenger.preferredDepartureTime)
        ) return { kind: "time" as const, driver };
        const stops = ride.pickupOrder.map((id) => byId.get(id)!.coordinate!);
        const insertion = insertionCostKm(
          driver.coordinate!,
          stops,
          passenger.coordinate!,
          options.destination,
        );
        if (insertion.costKm > options.maximumDetourKm) {
          return { kind: "detour" as const, driver, insertion };
        }
        const fillBonus = options.fillVehicles ? ride.passengerIds.length * 0.05 : 0;
        return {
          kind: "valid" as const,
          driver,
          insertion,
          score: insertion.costKm - fillBonus,
        };
      })
      .filter((candidate) => candidate !== null);

    const valid = candidates
      .filter((candidate) => candidate.kind === "valid")
      .sort((a, b) => {
        return a.score - b.score || a.driver.id.localeCompare(b.driver.id);
      });
    const winner = valid[0];
    if (winner) {
      const ride = rides.get(winner.driver.id)!;
      ride.passengerIds.push(passenger.id);
      ride.pickupOrder.splice(winner.insertion.index, 0, passenger.id);
      ride.explanations.push(
        `${passenger.name} added with approximately ${winner.insertion.costKm.toFixed(1)} km detour.`,
      );
      assignedIds.add(passenger.id);
      continue;
    }
    let reason: UnassignedReason = "No compatible driver";
    if (drivers.length === 0) reason = "No available seats";
    else if (candidates.length === 0) reason = "No available seats";
    else if (candidates.every((candidate) => candidate.kind === "time")) {
      reason = "Departure time mismatch";
    } else if (candidates.some((candidate) => candidate.kind === "detour")) {
      reason = "Maximum detour exceeded";
    }
    unassigned.push({ participantId: passenger.id, reason });
  }

  for (const driver of drivers) {
    const ride = rides.get(driver.id)!;
    ride.estimatedDistanceKm = routeDistanceKm(
      driver.coordinate!,
      ride.pickupOrder.map((id) => byId.get(id)!.coordinate!),
      options.destination,
    );
  }
  const usedRides = [...rides.values()].filter(
    (ride) => ride.passengerIds.length > 0 || ride.locked,
  );
  const totalAvailableSeats = drivers.reduce(
    (sum, driver) => sum + Math.max(0, (driver.vehicleCapacity ?? 1) - 1),
    0,
  );
  const usedSeats = usedRides.reduce((sum, ride) => sum + ride.passengerIds.length, 0);
  return {
    rides: usedRides,
    unassigned: unassigned.sort((a, b) => a.participantId.localeCompare(b.participantId)),
    promotedDriverIds,
    summary: {
      totalParticipants: people.length,
      driversUsed: usedRides.length,
      assignedPassengers: usedSeats,
      unassignedPassengers: unassigned.length,
      totalAvailableSeats,
      usedSeats,
      capacityUtilization:
        totalAvailableSeats === 0 ? 0 : Math.round((usedSeats / totalAvailableSeats) * 100),
      approximateTotalDistanceKm: Number(
        usedRides.reduce((sum, ride) => sum + ride.estimatedDistanceKm, 0).toFixed(1),
      ),
    },
  };
}
