import { createHash } from "node:crypto";
import { PrismaClient, type ParticipantRole, type ParticipantStatus } from "@prisma/client";
import { addDays } from "date-fns";

const db = new PrismaClient();
const publicId = "seed-community-service-day";
const organizerToken = process.env.SEED_ORGANIZER_TOKEN ?? "seed-organizer-token-use-local-only-2026";
const participantToken = process.env.SEED_PARTICIPANT_TOKEN ?? "seed-participant-token-use-local-only-2026";
const secret = process.env.EVENT_TOKEN_SECRET ?? "development-only-secret-change-me-now";
const hash = (token: string) =>
  createHash("sha256").update(`${secret}:${token}`).digest("hex");

type SeedPerson = {
  name: string;
  role: ParticipantRole;
  capacity?: number;
  status?: ParticipantStatus;
  address: string;
  latitude?: number;
  longitude?: number;
  time?: string;
};

const people: SeedPerson[] = [
  { name: "Maya Chen", role: "DRIVER", capacity: 5, address: "1200 Market St, Philadelphia, PA", latitude: 39.9512, longitude: -75.1602 },
  { name: "Jon Bell", role: "DRIVER", capacity: 4, address: "2201 Pine St, Philadelphia, PA", latitude: 39.9471, longitude: -75.1780 },
  { name: "Nia Foster", role: "DRIVER", capacity: 7, address: "700 E Passyunk Ave, Philadelphia, PA", latitude: 39.9402, longitude: -75.1512 },
  { name: "Omar Haddad", role: "DRIVER", capacity: 4, address: "4100 Baltimore Ave, Philadelphia, PA", latitude: 39.9490, longitude: -75.2056 },
  { name: "Priya Shah", role: "DRIVER", capacity: 5, address: "1801 N Broad St, Philadelphia, PA", latitude: 39.9805, longitude: -75.1572 },
  { name: "Eli Turner", role: "EITHER", capacity: 4, address: "900 Spruce St, Philadelphia, PA", latitude: 39.9462, longitude: -75.1563 },
  { name: "Sofia Reyes", role: "EITHER", capacity: 5, address: "2400 South St, Philadelphia, PA", latitude: 39.9452, longitude: -75.1808 },
  { name: "Caleb Wright", role: "EITHER", capacity: 3, address: "3400 Walnut St, Philadelphia, PA", latitude: 39.9532, longitude: -75.1925 },
  { name: "Avery Brooks", role: "PASSENGER", address: "1500 Locust St, Philadelphia, PA", latitude: 39.9487, longitude: -75.1668 },
  { name: "Leila Grant", role: "PASSENGER", address: "2100 Chestnut St, Philadelphia, PA", latitude: 39.9522, longitude: -75.1762 },
  { name: "Marcus Lee", role: "PASSENGER", address: "600 Washington Ave, Philadelphia, PA", latitude: 39.9352, longitude: -75.1543 },
  { name: "Tessa Morgan", role: "PASSENGER", address: "800 N 2nd St, Philadelphia, PA", latitude: 39.9654, longitude: -75.1401 },
  { name: "Noah Kim", role: "PASSENGER", address: "2900 W Girard Ave, Philadelphia, PA", latitude: 39.9738, longitude: -75.1835 },
  { name: "Imani Price", role: "PASSENGER", address: "5200 Cedar Ave, Philadelphia, PA", latitude: 39.9485, longitude: -75.2264 },
  { name: "Theo Martin", role: "PASSENGER", address: "1001 S 10th St, Philadelphia, PA", latitude: 39.9374, longitude: -75.1588 },
  { name: "Grace Park", role: "PASSENGER", address: "1600 Arch St, Philadelphia, PA", latitude: 39.9547, longitude: -75.1665 },
  { name: "Miles Scott", role: "PASSENGER", address: "2300 Fairmount Ave, Philadelphia, PA", latitude: 39.9671, longitude: -75.1755 },
  { name: "Zara Patel", role: "PASSENGER", address: "400 Bainbridge St, Philadelphia, PA", latitude: 39.9412, longitude: -75.1494 },
  { name: "Finn Baker", role: "PASSENGER", address: "4800 Woodland Ave, Philadelphia, PA", latitude: 39.9430, longitude: -75.2157 },
  { name: "Ruby Evans", role: "PASSENGER", address: "1100 N Front St, Philadelphia, PA", latitude: 39.9690, longitude: -75.1351 },
  { name: "Dante Cole", role: "PASSENGER", address: "Invalid address example", status: "INVALID_ADDRESS" },
  { name: "Wren Ellis", role: "PASSENGER", address: "6200 Germantown Ave, Philadelphia, PA", latitude: 40.0450, longitude: -75.1820, time: "22:30" },
  { name: "Mae Johnson", role: "PASSENGER", address: "7600 City Ave, Philadelphia, PA", latitude: 40.0442, longitude: -75.2492 },
  { name: "Ravi Singh", role: "PASSENGER", address: "1300 Race St, Philadelphia, PA", latitude: 39.9558, longitude: -75.1607, status: "CANCELED" },
];

async function main() {
  const existing = await db.event.findUnique({ where: { publicId } });
  if (existing) await db.event.delete({ where: { id: existing.id } });
  const eventDate = addDays(new Date(), 14);
  await db.event.create({
    data: {
      publicId,
      name: "Community Service Day",
      description: "Volunteer transportation for a fictional neighborhood cleanup.",
      destinationAddress: "1 Boathouse Row, Philadelphia, PA",
      destinationLatitude: 39.9697,
      destinationLongitude: -75.1870,
      eventDate,
      departureTime: "08:00",
      returnTime: "15:30",
      expiresAt: addDays(eventDate, 7),
      accessTokens: {
        create: [
          { tokenHash: hash(organizerToken), tokenType: "ORGANIZER", expiresAt: addDays(eventDate, 7) },
          { tokenHash: hash(participantToken), tokenType: "PARTICIPANT_REGISTRATION", expiresAt: addDays(eventDate, 7) },
        ],
      },
      participants: {
        create: people.map((person, index) => ({
          name: person.name,
          email: `${person.name.toLowerCase().replace(" ", ".")}@example.test`,
          phone: `215-555-${String(1000 + index)}`,
          originalAddress: person.address,
          formattedAddress: person.latitude ? person.address : null,
          latitude: person.latitude,
          longitude: person.longitude,
          role: person.role,
          vehicleCapacity: person.capacity,
          preferredDepartureTime: person.time ?? "08:00",
          status: person.status ?? "CONFIRMED",
          inputSource: "MANUAL",
          geocodingStatus: person.latitude ? "SUCCESSFUL" : "FAILED",
          geocodingProvider: "seed",
          lastGeocodedAt: new Date(),
        })),
      },
    },
  });
  console.log(`Seeded "${publicId}" with ${people.length} fictional participants. Access tokens were not logged.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Seed failed.");
    process.exitCode = 1;
  })
  .finally(async () => db.$disconnect());
