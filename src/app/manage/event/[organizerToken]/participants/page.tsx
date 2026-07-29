import Link from "next/link";
import { TokenType } from "@prisma/client";
import { participantStatusAction } from "@/app/actions";
import { db } from "@/lib/db";
import { authorizeToken } from "@/lib/tokens";

const filters = ["everyone", "drivers", "passengers", "either", "confirmed", "unassigned", "invalid-addresses", "canceled"] as const;

export default async function ParticipantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ organizerToken: string }>;
  searchParams: Promise<{ filter?: string; q?: string; added?: string; updated?: string }>;
}) {
  const { organizerToken } = await params;
  const query = await searchParams;
  const event = await authorizeToken(organizerToken, TokenType.ORGANIZER);
  if (!event) return null;
  const activeFilter = filters.includes(query.filter as (typeof filters)[number]) ? query.filter! : "everyone";
  const participants = await db.participant.findMany({
    where: {
      eventId: event.id,
      ...(query.q ? { name: { contains: query.q } } : {}),
      ...(activeFilter === "drivers" ? { role: "DRIVER" } : {}),
      ...(activeFilter === "passengers" ? { role: "PASSENGER" } : {}),
      ...(activeFilter === "either" ? { role: "EITHER" } : {}),
      ...(activeFilter === "confirmed" ? { status: "CONFIRMED" } : {}),
      ...(activeFilter === "unassigned" ? { status: "UNASSIGNED" } : {}),
      ...(activeFilter === "invalid-addresses" ? { status: "INVALID_ADDRESS" } : {}),
      ...(activeFilter === "canceled" ? { status: "CANCELED" } : {}),
    },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });
  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-black">Participants</h1><p className="mt-1 text-[#60736d]">{participants.length} shown</p></div>
        <div className="flex gap-2">
          <Link href={`/manage/event/${organizerToken}/participants/bulk`} className="button button-secondary">Quick add 3</Link>
          <Link href={`/manage/event/${organizerToken}/participants/new`} className="button button-primary">Add participant</Link>
        </div>
      </div>
      {(query.added || query.updated) && <div className="alert success mt-4" role="status">Participant {query.updated ? "updated" : "added"}.</div>}
      <form className="mt-5 flex gap-2" action={`/manage/event/${organizerToken}/participants`}>
        <label htmlFor="q" className="sr-only">Search by name</label>
        <input id="q" name="q" type="search" defaultValue={query.q} placeholder="Search by name" className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#aebdb8] bg-white px-3" />
        <button className="button button-secondary" type="submit">Search</button>
      </form>
      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2" aria-label="Participant filters">
        {filters.map((filter) => (
          <Link
            key={filter}
            href={`/manage/event/${organizerToken}/participants?filter=${filter}`}
            aria-current={activeFilter === filter ? "page" : undefined}
            className={`button min-w-max text-sm ${activeFilter === filter ? "button-primary" : "button-secondary"}`}
          >
            {filter.replace("-", " ")}
          </Link>
        ))}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {participants.map((participant) => (
          <article key={participant.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-lg font-black">{participant.name}</h2><p className="mt-1 text-sm text-[#60736d]">{participant.originalAddress}</p></div>
              <span className="badge">{participant.role.toLowerCase()}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              <span className="badge">{participant.status.toLowerCase().replace("_", " ")}</span>
              {participant.vehicleCapacity && <span className="badge">{participant.vehicleCapacity - 1} passenger seats</span>}
              {participant.geocodingStatus === "FAILED" && <span className="badge !bg-[#fff0ed] !text-[#b42318]">address issue</span>}
            </div>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-[#d9e3df] pt-4">
              <Link href={`/manage/event/${organizerToken}/participants/${participant.id}/edit`} className="button button-secondary text-sm">Edit</Link>
              <form action={participantStatusAction.bind(null, organizerToken, participant.id, "confirm")}><button className="button button-secondary text-sm" disabled={participant.status === "CONFIRMED"}>Confirm</button></form>
              {participant.geocodingStatus === "FAILED" && <form action={participantStatusAction.bind(null, organizerToken, participant.id, "retry")}><button className="button button-secondary text-sm">Retry address</button></form>}
              <details className="relative">
                <summary className="button button-secondary text-sm">More</summary>
                <div className="mt-2 grid min-w-44 gap-2 rounded-xl border border-[#d9e3df] bg-white p-2 md:absolute md:right-0 md:z-10">
                  <form action={participantStatusAction.bind(null, organizerToken, participant.id, "duplicate")}><button className="button button-secondary w-full text-sm">Duplicate</button></form>
                  <form action={participantStatusAction.bind(null, organizerToken, participant.id, "cancel")}><button className="button button-secondary w-full text-sm">Cancel</button></form>
                  <form action={participantStatusAction.bind(null, organizerToken, participant.id, "delete")}><button className="button button-danger w-full text-sm">Delete</button></form>
                </div>
              </details>
            </div>
          </article>
        ))}
        {!participants.length && <div className="card p-8 text-center lg:col-span-2"><h2 className="font-black">No participants found</h2><p className="mt-2 text-[#60736d]">Adjust the filter or add the first participant.</p></div>}
      </div>
    </main>
  );
}
