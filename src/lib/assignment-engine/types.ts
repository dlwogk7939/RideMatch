export type Coordinate = { latitude: number; longitude: number };

export type AssignmentParticipant = {
  id: string;
  name: string;
  role: "driver" | "passenger" | "either";
  status:
    | "pending"
    | "confirmed"
    | "assigned"
    | "unassigned"
    | "canceled"
    | "invalid-address";
  vehicleCapacity?: number;
  preferredDepartureTime?: string;
  coordinate?: Coordinate;
};

export type LockedRide = { driverId: string; passengerIds: string[] };

export type AssignmentOptions = {
  destination: Coordinate;
  maximumDetourKm: number;
  allowEitherDrivers: boolean;
  requireDepartureTimeCompatibility: boolean;
  fillVehicles: boolean;
  preserveLocked: boolean;
  lockedRides?: LockedRide[];
};

export type AssignedRide = {
  driverId: string;
  passengerIds: string[];
  pickupOrder: string[];
  estimatedDistanceKm: number;
  locked: boolean;
  explanations: string[];
};

export type UnassignedReason =
  | "No available seats"
  | "Address could not be geocoded"
  | "Departure time mismatch"
  | "Maximum detour exceeded"
  | "No compatible driver"
  | "Participant not confirmed"
  | "Registration canceled";

export type AssignmentResult = {
  rides: AssignedRide[];
  unassigned: Array<{ participantId: string; reason: UnassignedReason }>;
  promotedDriverIds: string[];
  summary: {
    totalParticipants: number;
    driversUsed: number;
    assignedPassengers: number;
    unassignedPassengers: number;
    totalAvailableSeats: number;
    usedSeats: number;
    capacityUtilization: number;
    approximateTotalDistanceKm: number;
  };
};
