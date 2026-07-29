import Link from "next/link";
import { TokenType } from "@prisma/client";
import { CopyButton } from "@/components/copy-button";
import { db } from "@/lib/db";
import { authorizeToken } from "@/lib/tokens";
import { formatDate } from "@/lib/utils";

export default async function EventDashboard({
  params,
  searchParams,
}: {
  params: Promise<{ organizerToken: string }>;
  searchParams: Promise<{ participantToken?: string; created?: string }>;
}) {
  const { organizerToken } = await params;
  const query = await searchParams;
  const event = await authorizeToken(organizerToken, TokenType.ORGANIZER);
  if (!event) return null;
  const [participants, assignmentCount] = await Promise.all([
    db.participant.findMany({ where: { eventId: event.id } }),
    db.rideAssignment.count({ where: { eventId: event.id } }),
  ]);
  const drivers = participants.filter((person) => person.role !== "PASSENGER");
  const seats = drivers.reduce((sum, driver) => sum + Math.max(0, (driver.vehicleCapacity ?? 1) - 1), 0);
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const manageUrl = `${origin}/manage/event/${organizerToken}`;
  const registrationUrl = query.participantToken
    ? `${origin}/join/event/${query.participantToken}`
    : undefined;
  const stats = [
    ["Participants", participants.length],
    ["Potential drivers", drivers.length],
    ["Available seats", seats],
    ["Address issues", participants.filter((person) => person.geocodingStatus === "FAILED").length],
  ];
  return (
    <main className="grid gap-5">
      {query.created && (
        <div className="alert success" role="status">
          Event created. Save the management link now—anyone with it can edit this event.
        </div>
      )}
      <section className="card overflow-hidden">
        <div className="bg-[#087f5b] p-5 text-white md:p-7">
          <p className="text-sm font-bold text-white/80">{formatDate(event.eventDate)} · {event.departureTime}</p>
          <h1 className="mt-1 text-3xl font-black">{event.name}</h1>
          <p className="mt-2 text-white/85">{event.destinationAddress}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4">
          {stats.map(([label, value]) => (
            <div key={label} className="border-b border-r border-[#d9e3df] p-4">
              <p className="text-2xl font-black">{value}</p><p className="text-xs font-bold text-[#60736d]">{label}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <article className="card p-5">
          <h2 className="text-lg font-black">Quick actions</h2>
          <div className="mt-4 grid gap-3">
            <Link href={`/manage/event/${organizerToken}/participants/new`} className="button button-primary">Add participant</Link>
            <Link href={`/manage/event/${organizerToken}/assignments`} className="button button-secondary">
              {assignmentCount ? "Review assignments" : "Generate assignments"}
            </Link>
          </div>
        </article>
        <article className="card p-5">
          <h2 className="text-lg font-black">Private links</h2>
          <p className="hint mt-2">Treat the organizer link like a password. It is never logged by the app.</p>
          <div className="mt-4 grid gap-3">
            <CopyButton text={manageUrl} label="Copy management link" />
            {registrationUrl ? (
              <CopyButton text={registrationUrl} label="Copy registration link" />
            ) : (
              <p className="alert text-sm">The registration link is only revealed when created or rotated. Save it somewhere secure.</p>
            )}
          </div>
        </article>
      </section>
      <p className="hint text-center">This event expires on {formatDate(event.expiresAt)}.</p>
    </main>
  );
}
