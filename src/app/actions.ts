"use server";

import { addDays } from "date-fns";
import { ParticipantRole, TokenType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { assignRides } from "@/lib/assignment-engine";
import { getGeocodingProvider } from "@/lib/geocoding";
import {
  ManualParticipantAdapter,
  RegistrationFormAdapter,
} from "@/lib/participant-ingestion/adapters";
import { saveParticipant } from "@/lib/participant-ingestion/save";
import { authorizeToken, generateAccessToken, hashAccessToken } from "@/lib/tokens";
import { eventSchema, participantSchema, registrationSchema } from "@/lib/validation";

const formString = (data: FormData, key: string) => String(data.get(key) ?? "");
const formBoolean = (data: FormData, key: string) => data.get(key) === "on";
const retentionDays = () =>
  Math.max(1, Number(process.env.DEFAULT_EVENT_RETENTION_DAYS ?? 7));

function formError(message: string) {
  return `?error=${encodeURIComponent(message)}`;
}

export async function createEventAction(formData: FormData) {
  const parsed = eventSchema.safeParse({
    name: formString(formData, "name"),
    destinationAddress: formString(formData, "destinationAddress"),
    eventDate: formString(formData, "eventDate"),
    departureTime: formString(formData, "departureTime"),
    returnTime: formString(formData, "returnTime"),
    description: formString(formData, "description"),
  });
  if (!parsed.success) {
    redirect(`/events/new${formError(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  const organizerToken = generateAccessToken();
  const participantToken = generateAccessToken();
  const expiresAt = addDays(parsed.data.eventDate, retentionDays());
  const destination = await getGeocodingProvider().geocode(
    parsed.data.destinationAddress,
  ).catch(() => undefined);
  const event = await db.event.create({
    data: {
      publicId: crypto.randomUUID(),
      name: parsed.data.name,
      description: parsed.data.description,
      destinationAddress: parsed.data.destinationAddress,
      destinationLatitude: destination?.latitude,
      destinationLongitude: destination?.longitude,
      eventDate: parsed.data.eventDate,
      departureTime: parsed.data.departureTime,
      returnTime: parsed.data.returnTime || null,
      expiresAt,
      accessTokens: {
        create: [
          {
            tokenHash: hashAccessToken(organizerToken),
            tokenType: "ORGANIZER",
            expiresAt,
          },
          {
            tokenHash: hashAccessToken(participantToken),
            tokenType: "PARTICIPANT_REGISTRATION",
            expiresAt,
          },
        ],
      },
    },
  });
  if (!event) throw new Error("Event could not be created.");
  redirect(`/manage/event/${organizerToken}?participantToken=${participantToken}&created=1`);
}

export async function addParticipantAction(token: string, formData: FormData) {
  const event = await authorizeToken(token, TokenType.ORGANIZER);
  if (!event) redirect("/expired");
  const parsed = participantSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email"),
    phone: formString(formData, "phone"),
    address: formString(formData, "address"),
    role: formString(formData, "role"),
    vehicleCapacity: formString(formData, "vehicleCapacity") || undefined,
    preferredDepartureTime:
      formString(formData, "preferredDepartureTime") || undefined,
    notes: formString(formData, "notes"),
  });
  if (!parsed.success) {
    redirect(
      `/manage/event/${token}/participants/new${formError(parsed.error.issues[0]?.message ?? "Check the form.")}`,
    );
  }
  const [normalized] = await new ManualParticipantAdapter().parse(parsed.data);
  await saveParticipant(event.id, normalized);
  const next = formString(formData, "intent") === "add-another" ? "/new?added=1" : "?added=1";
  revalidatePath(`/manage/event/${token}`);
  redirect(`/manage/event/${token}/participants${next}`);
}

export async function addParticipantsBulkAction(token: string, formData: FormData) {
  const event = await authorizeToken(token, TokenType.ORGANIZER);
  if (!event) redirect("/expired");
  const entries = [0, 1, 2]
    .filter((index) => formString(formData, `name-${index}`).trim())
    .map((index) => ({
      name: formString(formData, `name-${index}`),
      email: "",
      phone: formString(formData, `phone-${index}`),
      address: formString(formData, `address-${index}`),
      role: formString(formData, `role-${index}`),
      vehicleCapacity: formString(formData, `vehicleCapacity-${index}`) || undefined,
      preferredDepartureTime: undefined,
      notes: undefined,
    }));
  if (!entries.length) {
    redirect(`/manage/event/${token}/participants/bulk${formError("Enter at least one person.")}`);
  }
  const parsedEntries = entries.map((entry) => participantSchema.safeParse(entry));
  const failed = parsedEntries.find((entry) => !entry.success);
  if (failed && !failed.success) {
    redirect(
      `/manage/event/${token}/participants/bulk${formError(failed.error.issues[0]?.message ?? "Check the entries.")}`,
    );
  }
  for (const parsed of parsedEntries) {
    if (!parsed.success) continue;
    const [normalized] = await new ManualParticipantAdapter().parse(parsed.data);
    await saveParticipant(event.id, normalized);
  }
  revalidatePath(`/manage/event/${token}`);
  redirect(`/manage/event/${token}/participants?added=${entries.length}`);
}

const registrationAttempts = new Map<string, number[]>();

export async function registerParticipantAction(token: string, formData: FormData) {
  const event = await authorizeToken(token, TokenType.PARTICIPANT_REGISTRATION);
  if (!event || !event.registrationEnabled) redirect("/expired");
  if (event.registrationDeadline && event.registrationDeadline <= new Date()) {
    redirect(`/join/event/${token}${formError("Registration has closed.")}`);
  }
  const now = Date.now();
  const recent = (registrationAttempts.get(token) ?? []).filter(
    (time) => now - time < 60_000,
  );
  if (recent.length >= 5) {
    redirect(`/join/event/${token}${formError("Too many attempts. Please wait a minute.")}`);
  }
  registrationAttempts.set(token, [...recent, now]);
  const parsed = registrationSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email"),
    phone: formString(formData, "phone"),
    address: formString(formData, "address"),
    canDrive: formBoolean(formData, "canDrive"),
    vehicleCapacity: formString(formData, "vehicleCapacity") || undefined,
    preferredDepartureTime:
      formString(formData, "preferredDepartureTime") || undefined,
    notes: formString(formData, "notes"),
  });
  if (!parsed.success) {
    redirect(`/join/event/${token}${formError(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  const [normalized] = await new RegistrationFormAdapter().parse(parsed.data);
  await saveParticipant(event.id, normalized);
  redirect(`/join/event/${token}/confirmation`);
}

export async function participantStatusAction(
  token: string,
  participantId: string,
  action: "confirm" | "cancel" | "delete" | "duplicate" | "retry",
  formData?: FormData,
) {
  void formData;
  const event = await authorizeToken(token, TokenType.ORGANIZER);
  if (!event) redirect("/expired");
  const participant = await db.participant.findFirst({
    where: { id: participantId, eventId: event.id },
  });
  if (!participant) throw new Error("Participant not found.");
  if (action === "delete") {
    await db.participant.delete({ where: { id: participant.id } });
  } else if (action === "duplicate") {
    await db.participant.create({
      data: {
        eventId: event.id,
        name: `${participant.name} copy`,
        email: participant.email,
        phone: participant.phone,
        originalAddress: participant.originalAddress,
        formattedAddress: participant.formattedAddress,
        latitude: participant.latitude,
        longitude: participant.longitude,
        role: participant.role,
        vehicleCapacity: participant.vehicleCapacity,
        preferredDepartureTime: participant.preferredDepartureTime,
        notes: participant.notes,
        status: "PENDING",
        inputSource: "MANUAL",
        geocodingStatus: participant.geocodingStatus,
        geocodingProvider: participant.geocodingProvider,
        lastGeocodedAt: participant.lastGeocodedAt,
      },
    });
  } else if (action === "retry") {
    const result = await getGeocodingProvider()
      .geocode(participant.originalAddress)
      .catch(() => undefined);
    await db.participant.update({
      where: { id: participant.id },
      data: result
        ? {
            formattedAddress: result.formattedAddress,
            latitude: result.latitude,
            longitude: result.longitude,
            geocodingStatus: "SUCCESSFUL",
            geocodingProvider: result.provider,
            lastGeocodedAt: new Date(),
            status: participant.status === "INVALID_ADDRESS" ? "PENDING" : participant.status,
          }
        : { geocodingStatus: "FAILED", status: "INVALID_ADDRESS", lastGeocodedAt: new Date() },
    });
  } else {
    await db.participant.update({
      where: { id: participant.id },
      data: { status: action === "confirm" ? "CONFIRMED" : "CANCELED" },
    });
  }
  revalidatePath(`/manage/event/${token}/participants`);
}

export async function updateParticipantAction(
  token: string,
  participantId: string,
  formData: FormData,
) {
  const event = await authorizeToken(token, TokenType.ORGANIZER);
  if (!event) redirect("/expired");
  const existing = await db.participant.findFirst({
    where: { id: participantId, eventId: event.id },
  });
  if (!existing) throw new Error("Participant not found.");
  const parsed = participantSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email"),
    phone: formString(formData, "phone"),
    address: formString(formData, "address"),
    role: formString(formData, "role"),
    vehicleCapacity: formString(formData, "vehicleCapacity") || undefined,
    preferredDepartureTime:
      formString(formData, "preferredDepartureTime") || undefined,
    notes: formString(formData, "notes"),
  });
  if (!parsed.success) {
    redirect(
      `/manage/event/${token}/participants/${participantId}/edit${formError(parsed.error.issues[0]?.message ?? "Check the form.")}`,
    );
  }
  const location =
    parsed.data.address === existing.originalAddress
      ? undefined
      : await getGeocodingProvider().geocode(parsed.data.address).catch(() => null);
  await db.participant.update({
    where: { id: participantId },
    data: {
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      originalAddress: parsed.data.address,
      role: parsed.data.role.toUpperCase() as ParticipantRole,
      vehicleCapacity:
        parsed.data.role === "passenger" ? null : parsed.data.vehicleCapacity,
      preferredDepartureTime: parsed.data.preferredDepartureTime || null,
      notes: parsed.data.notes || null,
      ...(location === null
        ? { geocodingStatus: "FAILED" as const, status: "INVALID_ADDRESS" as const }
        : location
          ? {
              formattedAddress: location.formattedAddress,
              latitude: location.latitude,
              longitude: location.longitude,
              geocodingStatus: "SUCCESSFUL" as const,
              geocodingProvider: location.provider,
              lastGeocodedAt: new Date(),
              status: existing.status === "INVALID_ADDRESS" ? "PENDING" as const : existing.status,
            }
          : {}),
    },
  });
  revalidatePath(`/manage/event/${token}/participants`);
  redirect(`/manage/event/${token}/participants?updated=1`);
}

export async function generateAssignmentsAction(token: string, formData: FormData) {
  const event = await authorizeToken(token, TokenType.ORGANIZER);
  if (!event) redirect("/expired");
  if (event.destinationLatitude === null || event.destinationLongitude === null) {
    redirect(`/manage/event/${token}/assignments${formError("Destination could not be geocoded.")}`);
  }
  const participants = await db.participant.findMany({
    where: { eventId: event.id },
    orderBy: { id: "asc" },
  });
  const locked = await db.rideAssignment.findMany({
    where: { eventId: event.id, locked: true },
    include: { passengers: { orderBy: { pickupOrder: "asc" } } },
  });
  const result = assignRides(
    participants.map((person) => ({
      id: person.id,
      name: person.name,
      role: person.role.toLowerCase() as "driver" | "passenger" | "either",
      status: person.status.toLowerCase().replace("_", "-") as
        | "pending"
        | "confirmed"
        | "assigned"
        | "unassigned"
        | "canceled"
        | "invalid-address",
      vehicleCapacity: person.vehicleCapacity ?? undefined,
      preferredDepartureTime: person.preferredDepartureTime ?? undefined,
      coordinate:
        person.latitude !== null && person.longitude !== null
          ? { latitude: person.latitude, longitude: person.longitude }
          : undefined,
    })),
    {
      destination: {
        latitude: event.destinationLatitude,
        longitude: event.destinationLongitude,
      },
      maximumDetourKm: Number(formString(formData, "maximumDetourKm") || 15),
      allowEitherDrivers: formBoolean(formData, "allowEitherDrivers"),
      requireDepartureTimeCompatibility: formBoolean(formData, "requireDepartureTimeCompatibility"),
      fillVehicles: formBoolean(formData, "fillVehicles"),
      preserveLocked: formBoolean(formData, "preserveLocked"),
      lockedRides: locked.map((ride) => ({
        driverId: ride.driverParticipantId,
        passengerIds: ride.passengers.map((passenger) => passenger.passengerParticipantId),
      })),
    },
  );

  await db.$transaction(async (transaction) => {
    const preservedIds = new Set(locked.map((ride) => ride.id));
    await transaction.rideAssignment.deleteMany({
      where: { eventId: event.id, id: { notIn: [...preservedIds] } },
    });
    for (const ride of result.rides) {
      if (ride.locked) continue;
      await transaction.rideAssignment.create({
        data: {
          eventId: event.id,
          driverParticipantId: ride.driverId,
          estimatedDistance: ride.estimatedDistanceKm,
          estimatedDuration: Math.round(ride.estimatedDistanceKm * 2),
          passengers: {
            create: ride.pickupOrder.map((passengerId, index) => ({
              passengerParticipantId: passengerId,
              pickupOrder: index + 1,
            })),
          },
        },
      });
    }
    await transaction.participant.updateMany({
      where: { eventId: event.id, status: { in: ["ASSIGNED", "UNASSIGNED"] } },
      data: { status: "CONFIRMED" },
    });
    if (result.rides.flatMap((ride) => ride.passengerIds).length) {
      await transaction.participant.updateMany({
        where: {
          id: { in: result.rides.flatMap((ride) => ride.passengerIds) },
          eventId: event.id,
        },
        data: { status: "ASSIGNED" },
      });
    }
    if (result.unassigned.length) {
      await transaction.participant.updateMany({
        where: {
          id: { in: result.unassigned.map((person) => person.participantId) },
          eventId: event.id,
          status: { notIn: ["CANCELED", "INVALID_ADDRESS"] },
        },
        data: { status: "UNASSIGNED" },
      });
    }
  });
  revalidatePath(`/manage/event/${token}`);
  redirect(`/manage/event/${token}/assignments?generated=1`);
}

export async function assignmentEditAction(
  token: string,
  action: "move" | "remove" | "assign" | "lock" | "unlock" | "up" | "down",
  formData: FormData,
) {
  const event = await authorizeToken(token, TokenType.ORGANIZER);
  if (!event) redirect("/expired");
  const rideId = formString(formData, "rideId");
  const ride = await db.rideAssignment.findFirst({
    where: { id: rideId, eventId: event.id },
    include: { driver: true, passengers: { orderBy: { pickupOrder: "asc" } } },
  });
  if (!ride) throw new Error("Ride not found.");
  if (action === "lock" || action === "unlock") {
    await db.rideAssignment.update({
      where: { id: ride.id },
      data: { locked: action === "lock" },
    });
  } else if (action === "assign") {
    const passengerId = formString(formData, "passengerId");
    const participant = await db.participant.findFirst({
      where: {
        id: passengerId,
        eventId: event.id,
        status: { in: ["CONFIRMED", "UNASSIGNED"] },
        role: { not: "DRIVER" },
        drivingAssignments: { none: { eventId: event.id } },
      },
    });
    if (!participant || ride.locked) throw new Error("Passenger or ride is unavailable.");
    if (ride.passengers.length >= (ride.driver.vehicleCapacity ?? 1) - 1) {
      throw new Error("The vehicle has no available seats.");
    }
    await db.ridePassenger.create({
      data: {
        rideAssignmentId: ride.id,
        passengerParticipantId: participant.id,
        pickupOrder: ride.passengers.length + 1,
      },
    });
    await db.participant.update({ where: { id: participant.id }, data: { status: "ASSIGNED" } });
  } else {
    if (ride.locked) throw new Error("Unlock this ride before editing it.");
    const passengerId = formString(formData, "passengerId");
    const passenger = ride.passengers.find(
      (item) => item.passengerParticipantId === passengerId,
    );
    if (!passenger) throw new Error("Passenger assignment not found.");
    if (action === "remove") {
      await db.ridePassenger.delete({ where: { id: passenger.id } });
      await db.participant.update({ where: { id: passengerId }, data: { status: "UNASSIGNED" } });
    } else if (action === "move") {
      const targetId = formString(formData, "targetRideId");
      const target = await db.rideAssignment.findFirst({
        where: { id: targetId, eventId: event.id },
        include: { driver: true, passengers: true },
      });
      if (!target || target.locked) throw new Error("Target ride is unavailable.");
      if (target.passengers.length >= (target.driver.vehicleCapacity ?? 1) - 1) {
        throw new Error("The target vehicle has no available seats.");
      }
      await db.ridePassenger.update({
        where: { id: passenger.id },
        data: { rideAssignmentId: target.id, pickupOrder: target.passengers.length + 1 },
      });
    } else {
      const currentIndex = ride.passengers.findIndex((item) => item.id === passenger.id);
      const targetIndex = action === "up" ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex >= 0 && targetIndex < ride.passengers.length) {
        const other = ride.passengers[targetIndex];
        await db.$transaction([
          db.ridePassenger.update({
            where: { id: passenger.id },
            data: { pickupOrder: -1 },
          }),
          db.ridePassenger.update({
            where: { id: other.id },
            data: { pickupOrder: passenger.pickupOrder },
          }),
          db.ridePassenger.update({
            where: { id: passenger.id },
            data: { pickupOrder: other.pickupOrder },
          }),
        ]);
      }
    }
  }
  revalidatePath(`/manage/event/${token}/assignments`);
}

export async function eventSettingsAction(token: string, formData: FormData) {
  const event = await authorizeToken(token, TokenType.ORGANIZER);
  if (!event) redirect("/expired");
  const intent = formString(formData, "intent");
  if (intent === "delete") {
    await db.event.delete({ where: { id: event.id } });
    redirect("/?deleted=1");
  }
  await db.event.update({
    where: { id: event.id },
    data: {
      registrationEnabled: formBoolean(formData, "registrationEnabled"),
      registrationDeadline: formString(formData, "registrationDeadline")
        ? new Date(formString(formData, "registrationDeadline"))
        : null,
    },
  });
  revalidatePath(`/manage/event/${token}`);
  redirect(`/manage/event/${token}/settings?saved=1`);
}

export async function rotateRegistrationTokenAction(token: string, formData: FormData) {
  void formData;
  const event = await authorizeToken(token, TokenType.ORGANIZER);
  if (!event) redirect("/expired");
  const participantToken = generateAccessToken();
  await db.$transaction([
    db.eventAccessToken.updateMany({
      where: {
        eventId: event.id,
        tokenType: "PARTICIPANT_REGISTRATION",
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    }),
    db.eventAccessToken.create({
      data: {
        eventId: event.id,
        tokenHash: hashAccessToken(participantToken),
        tokenType: "PARTICIPANT_REGISTRATION",
        expiresAt: event.expiresAt,
      },
    }),
  ]);
  redirect(
    `/manage/event/${token}/settings?participantToken=${participantToken}&rotated=1`,
  );
}
