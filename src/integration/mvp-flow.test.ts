import { readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays } from "date-fns";
import { assignRides } from "@/lib/assignment-engine";
import { isTokenAccessAllowed } from "@/lib/access-policy";
import { normalizeParticipant } from "@/lib/participant-ingestion/normalize";
import { buildDriverMessage } from "@/lib/sharing";

const databaseFile = join(tmpdir(), `rideassign-integration-${process.pid}.db`);
const databaseUrl = `file:${databaseFile.replaceAll("\\", "/")}`;
const db = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
let eventId = "";
let firstRideId = "";
let secondRideId = "";
let movablePassengerId = "";

beforeAll(async () => {
  await rm(databaseFile, { force: true });
  const migration = await readFile(
    join(process.cwd(), "prisma/migrations/20260729000000_initial/migration.sql"),
    "utf8",
  );
  for (const statement of migration.split(/;\s*(?:\r?\n|$)/).map((sql) => sql.trim()).filter(Boolean)) {
    await db.$executeRawUnsafe(statement);
  }
});

afterAll(async () => {
  await db.$disconnect();
  await rm(databaseFile, { force: true });
});

describe.sequential("temporary event MVP integration", () => {
  it("creates an event with separate organizer and registration capabilities", async () => {
    const eventDate = addDays(new Date(), 2);
    const event = await db.event.create({
      data: {
        publicId: crypto.randomUUID(),
        name: "Integration Event",
        destinationAddress: "1 Destination Way",
        destinationLatitude: 39.97,
        destinationLongitude: -75.18,
        eventDate,
        departureTime: "08:00",
        expiresAt: addDays(eventDate, 7),
        accessTokens: {
          create: [
            { tokenHash: "organizer-hash", tokenType: "ORGANIZER", expiresAt: addDays(eventDate, 7) },
            { tokenHash: "participant-hash", tokenType: "PARTICIPANT_REGISTRATION", expiresAt: addDays(eventDate, 7) },
          ],
        },
      },
      include: { accessTokens: true },
    });
    eventId = event.id;
    expect(event.accessTokens.map((token) => token.tokenType).sort()).toEqual([
      "ORGANIZER",
      "PARTICIPANT_REGISTRATION",
    ]);
  });

  it("normalizes and stores manual and registration participants", async () => {
    const manual = normalizeParticipant({
      name: "  Driver One ",
      address: "10 Driver Road",
      role: "driver",
      vehicleCapacity: 3,
      source: "manual",
    });
    await db.participant.create({
      data: {
        eventId,
        name: manual.name,
        originalAddress: manual.address,
        formattedAddress: manual.address,
        latitude: 39.94,
        longitude: -75.17,
        role: "DRIVER",
        vehicleCapacity: 3,
        status: "CONFIRMED",
        inputSource: "MANUAL",
        geocodingStatus: "SUCCESSFUL",
      },
    });
    await db.participant.createMany({
      data: [
        { eventId, name: "Driver Two", originalAddress: "20 Driver Road", formattedAddress: "20 Driver Road", latitude: 39.99, longitude: -75.17, role: "DRIVER", vehicleCapacity: 3, status: "CONFIRMED", inputSource: "MANUAL", geocodingStatus: "SUCCESSFUL" },
        { eventId, name: "Public Rider", originalAddress: "11 Rider Road", formattedAddress: "11 Rider Road", latitude: 39.941, longitude: -75.17, role: "PASSENGER", status: "CONFIRMED", inputSource: "REGISTRATION_FORM", geocodingStatus: "SUCCESSFUL" },
        { eventId, name: "Manual Rider", originalAddress: "21 Rider Road", formattedAddress: "21 Rider Road", latitude: 39.991, longitude: -75.17, role: "PASSENGER", status: "CONFIRMED", inputSource: "MANUAL", geocodingStatus: "SUCCESSFUL" },
        { eventId, name: "Third Rider", originalAddress: "12 Rider Road", formattedAddress: "12 Rider Road", latitude: 39.942, longitude: -75.17, role: "PASSENGER", status: "CONFIRMED", inputSource: "MANUAL", geocodingStatus: "SUCCESSFUL" },
      ],
    });
    expect(await db.participant.count({ where: { eventId } })).toBe(5);
  });

  it("generates and persists capacity-safe assignments", async () => {
    const people = await db.participant.findMany({ where: { eventId }, orderBy: { id: "asc" } });
    const result = assignRides(
      people.map((person) => ({
        id: person.id,
        name: person.name,
        role: person.role.toLowerCase() as "driver" | "passenger" | "either",
        status: "confirmed" as const,
        vehicleCapacity: person.vehicleCapacity ?? undefined,
        coordinate: { latitude: person.latitude!, longitude: person.longitude! },
      })),
      {
        destination: { latitude: 39.97, longitude: -75.18 },
        maximumDetourKm: 100,
        allowEitherDrivers: true,
        requireDepartureTimeCompatibility: false,
        fillVehicles: true,
        preserveLocked: true,
      },
    );
    for (const ride of result.rides) {
      await db.rideAssignment.create({
        data: {
          eventId,
          driverParticipantId: ride.driverId,
          passengers: {
            create: ride.pickupOrder.map((passengerId, index) => ({
              passengerParticipantId: passengerId,
              pickupOrder: index + 1,
            })),
          },
        },
      });
    }
    const rides = await db.rideAssignment.findMany({
      where: { eventId },
      include: { driver: true, passengers: true },
      orderBy: { driverParticipantId: "asc" },
    });
    expect(rides).toHaveLength(2);
    expect(rides.every((ride) => ride.passengers.length <= ride.driver.vehicleCapacity! - 1)).toBe(true);
    const sourceRide = rides.find((ride) => ride.passengers.length === 2)!;
    const targetRide = rides.find((ride) => ride.passengers.length === 1)!;
    firstRideId = sourceRide.id;
    secondRideId = targetRide.id;
    movablePassengerId = sourceRide.passengers[0].passengerParticipantId;
  });

  it("manually moves a passenger and builds a shareable message", async () => {
    const targetCount = await db.ridePassenger.count({ where: { rideAssignmentId: secondRideId } });
    await db.ridePassenger.update({
      where: { passengerParticipantId: movablePassengerId },
      data: { rideAssignmentId: secondRideId, pickupOrder: targetCount + 1 },
    });
    expect(await db.ridePassenger.count({ where: { rideAssignmentId: firstRideId } })).toBe(1);
    expect(await db.ridePassenger.count({ where: { rideAssignmentId: secondRideId } })).toBe(2);
    const message = buildDriverMessage({
      driverName: "Driver Two",
      eventName: "Integration Event",
      passengers: [{ name: "Public Rider", address: "11 Rider Road", pickupOrder: 1 }],
      destinationAddress: "1 Destination Way",
      departureTime: "08:00",
      routeLink: "https://example.test/route",
    });
    expect(message).toContain("Public Rider");
    expect(message).toContain("Destination");
  });

  it("blocks expired access and permanently cascades event deletion", async () => {
    expect(
      isTokenAccessAllowed(
        {
          tokenType: "ORGANIZER",
          expiresAt: addDays(new Date(), 1),
          revokedAt: null,
          event: { expiresAt: addDays(new Date(), -1), status: "ACTIVE" },
        },
        "ORGANIZER",
      ),
    ).toBe(false);
    await db.event.delete({ where: { id: eventId } });
    expect(await db.participant.count({ where: { eventId } })).toBe(0);
    expect(await db.rideAssignment.count({ where: { eventId } })).toBe(0);
    expect(await db.eventAccessToken.count({ where: { eventId } })).toBe(0);
  });
});
