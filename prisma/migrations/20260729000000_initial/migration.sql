-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "publicId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "destinationAddress" TEXT NOT NULL,
    "destinationLatitude" REAL,
    "destinationLongitude" REAL,
    "eventDate" DATETIME NOT NULL,
    "departureTime" TEXT NOT NULL,
    "returnTime" TEXT,
    "registrationEnabled" BOOLEAN NOT NULL DEFAULT true,
    "registrationDeadline" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "EventAccessToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "tokenType" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "revokedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EventAccessToken_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Participant" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "originalAddress" TEXT NOT NULL,
    "formattedAddress" TEXT,
    "latitude" REAL,
    "longitude" REAL,
    "role" TEXT NOT NULL,
    "vehicleCapacity" INTEGER,
    "preferredDepartureTime" TEXT,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "inputSource" TEXT NOT NULL,
    "sourceRowId" TEXT,
    "geocodingStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "geocodingProvider" TEXT,
    "lastGeocodedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Participant_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "RideAssignment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "driverParticipantId" TEXT NOT NULL,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "estimatedDistance" REAL,
    "estimatedDuration" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RideAssignment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RideAssignment_driverParticipantId_fkey" FOREIGN KEY ("driverParticipantId") REFERENCES "Participant" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "RidePassenger" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "rideAssignmentId" TEXT NOT NULL,
    "passengerParticipantId" TEXT NOT NULL,
    "pickupOrder" INTEGER NOT NULL,
    "estimatedPickupDistance" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RidePassenger_rideAssignmentId_fkey" FOREIGN KEY ("rideAssignmentId") REFERENCES "RideAssignment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RidePassenger_passengerParticipantId_fkey" FOREIGN KEY ("passengerParticipantId") REFERENCES "Participant" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Event_publicId_key" ON "Event"("publicId");
CREATE INDEX "Event_expiresAt_idx" ON "Event"("expiresAt");
CREATE INDEX "Event_status_idx" ON "Event"("status");
CREATE UNIQUE INDEX "EventAccessToken_tokenHash_key" ON "EventAccessToken"("tokenHash");
CREATE INDEX "EventAccessToken_eventId_tokenType_idx" ON "EventAccessToken"("eventId", "tokenType");
CREATE INDEX "EventAccessToken_expiresAt_idx" ON "EventAccessToken"("expiresAt");
CREATE INDEX "Participant_eventId_role_idx" ON "Participant"("eventId", "role");
CREATE INDEX "Participant_eventId_status_idx" ON "Participant"("eventId", "status");
CREATE UNIQUE INDEX "Participant_eventId_inputSource_sourceRowId_key" ON "Participant"("eventId", "inputSource", "sourceRowId");
CREATE UNIQUE INDEX "RideAssignment_eventId_driverParticipantId_key" ON "RideAssignment"("eventId", "driverParticipantId");
CREATE INDEX "RideAssignment_eventId_idx" ON "RideAssignment"("eventId");
CREATE UNIQUE INDEX "RidePassenger_passengerParticipantId_key" ON "RidePassenger"("passengerParticipantId");
CREATE UNIQUE INDEX "RidePassenger_rideAssignmentId_pickupOrder_key" ON "RidePassenger"("rideAssignmentId", "pickupOrder");
CREATE INDEX "RidePassenger_rideAssignmentId_idx" ON "RidePassenger"("rideAssignmentId");
