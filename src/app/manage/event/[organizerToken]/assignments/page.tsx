import { TokenType } from "@prisma/client";
import { assignmentEditAction, generateAssignmentsAction } from "@/app/actions";
import { CopyButton } from "@/components/copy-button";
import { ErrorBanner } from "@/components/error-banner";
import { ShareButton } from "@/components/share-button";
import { db } from "@/lib/db";
import { buildDriverMessage, buildPassengerMessage } from "@/lib/sharing";
import { authorizeToken } from "@/lib/tokens";

export default async function AssignmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ organizerToken: string }>;
  searchParams: Promise<{ error?: string; generated?: string }>;
}) {
  const { organizerToken } = await params;
  const query = await searchParams;
  const event = await authorizeToken(organizerToken, TokenType.ORGANIZER);
  if (!event) return null;
  const [rides, participants] = await Promise.all([
    db.rideAssignment.findMany({
      where: { eventId: event.id },
      include: {
        driver: true,
        passengers: {
          orderBy: { pickupOrder: "asc" },
          include: { passenger: true },
        },
      },
      orderBy: { driver: { name: "asc" } },
    }),
    db.participant.findMany({ where: { eventId: event.id }, orderBy: { name: "asc" } }),
  ]);
  const unassigned = participants.filter(
    (person) =>
      person.role !== "DRIVER" &&
      !rides.some((ride) =>
        ride.passengers.some((passenger) => passenger.passengerParticipantId === person.id),
      ) &&
      person.status !== "CANCELED",
  );
  const usedSeats = rides.reduce((sum, ride) => sum + ride.passengers.length, 0);
  const availableSeats = rides.reduce(
    (sum, ride) => sum + Math.max(0, (ride.driver.vehicleCapacity ?? 1) - 1),
    0,
  );
  const totalDistance = rides.reduce((sum, ride) => sum + (ride.estimatedDistance ?? 0), 0);
  const fullSummary = [
    `${event.name} ride plan`,
    `Destination: ${event.destinationAddress}`,
    `Departure: ${event.departureTime}`,
    "",
    ...rides.flatMap((ride) => [
      `${ride.driver.name} (${ride.passengers.length}/${Math.max(0, (ride.driver.vehicleCapacity ?? 1) - 1)} seats)`,
      ...ride.passengers.map((passenger) => `${passenger.pickupOrder}. ${passenger.passenger.name} — ${passenger.passenger.originalAddress}`),
      "",
    ]),
  ].join("\n");
  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-black">Assignments</h1><p className="mt-1 text-[#60736d]">Distances are approximate.</p></div>
        {rides.length > 0 && <div className="no-print flex gap-2"><CopyButton text={fullSummary} label="Copy summary" /><ShareButton title={`${event.name} ride plan`} text={fullSummary} /></div>}
      </div>
      <div className="mt-4"><ErrorBanner message={query.error} />{query.generated && <div className="alert success" role="status">Assignments generated.</div>}</div>
      {rides.length > 0 && (
        <section className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["Drivers used", rides.length],
            ["Assigned", usedSeats],
            ["Unassigned", unassigned.length],
            ["Utilization", `${availableSeats ? Math.round((usedSeats / availableSeats) * 100) : 0}%`],
          ].map(([label, value]) => <div className="card p-4" key={label}><p className="text-2xl font-black">{value}</p><p className="text-xs font-bold text-[#60736d]">{label}</p></div>)}
        </section>
      )}
      <section className="mt-5 grid gap-4">
        {rides.map((ride) => {
          const capacity = Math.max(0, (ride.driver.vehicleCapacity ?? 1) - 1);
          const routeLink = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(ride.driver.originalAddress)}&destination=${encodeURIComponent(event.destinationAddress)}&waypoints=${encodeURIComponent(ride.passengers.map((item) => item.passenger.originalAddress).join("|"))}`;
          const driverMessage = buildDriverMessage({
            driverName: ride.driver.name,
            eventName: event.name,
            passengers: ride.passengers.map((item) => ({
              name: item.passenger.name,
              address: item.passenger.originalAddress,
              pickupOrder: item.pickupOrder,
            })),
            destinationAddress: event.destinationAddress,
            departureTime: event.departureTime,
            routeLink,
          });
          return (
            <details key={ride.id} className="card overflow-hidden" open>
              <summary className="flex min-h-20 items-center justify-between gap-3 p-5">
                <div><h2 className="text-lg font-black">{ride.driver.name}</h2><p className="text-sm text-[#60736d]">{ride.passengers.length} passengers · {ride.passengers.length}/{capacity} seats</p></div>
                <span className="badge">{ride.locked ? "locked" : "ready"} ▾</span>
              </summary>
              <div className="border-t border-[#d9e3df] p-5">
                <div className="grid gap-2 text-sm md:grid-cols-2">
                  <p><strong>Phone:</strong> {ride.driver.phone || "Not provided"}</p>
                  <p><strong>Email:</strong> {ride.driver.email || "Not provided"}</p>
                  <p><strong>Approx. route:</strong> {(ride.estimatedDistance ?? 0).toFixed(1)} km</p>
                  <p><strong>Approx. duration:</strong> {ride.estimatedDuration ?? 0} min</p>
                </div>
                <ol className="mt-5 grid gap-3">
                  {ride.passengers.map((item, index) => (
                    <li key={item.id} className="rounded-xl bg-[#f2f7f5] p-4">
                      <div className="flex gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#087f5b] font-black text-white">{item.pickupOrder}</span><div><p className="font-black">{item.passenger.name}</p><p className="text-sm text-[#60736d]">{item.passenger.originalAddress}</p></div></div>
                      <div className="no-print mt-3 flex flex-wrap gap-2">
                        <form action={assignmentEditAction.bind(null, organizerToken, "up")}><input type="hidden" name="rideId" value={ride.id} /><input type="hidden" name="passengerId" value={item.passengerParticipantId} /><button className="button button-secondary text-sm" disabled={index === 0 || ride.locked}>↑</button></form>
                        <form action={assignmentEditAction.bind(null, organizerToken, "down")}><input type="hidden" name="rideId" value={ride.id} /><input type="hidden" name="passengerId" value={item.passengerParticipantId} /><button className="button button-secondary text-sm" disabled={index === ride.passengers.length - 1 || ride.locked}>↓</button></form>
                        <form action={assignmentEditAction.bind(null, organizerToken, "move")} className="flex min-w-0 flex-1 gap-2">
                          <input type="hidden" name="rideId" value={ride.id} /><input type="hidden" name="passengerId" value={item.passengerParticipantId} />
                          <label className="sr-only" htmlFor={`target-${item.id}`}>Move to driver</label>
                          <select id={`target-${item.id}`} name="targetRideId" className="min-h-11 min-w-0 flex-1 rounded-lg border bg-white px-2" disabled={ride.locked}>
                            {rides.filter((target) => target.id !== ride.id).map((target) => <option key={target.id} value={target.id}>{target.driver.name}</option>)}
                          </select>
                          <button className="button button-secondary text-sm" disabled={ride.locked || rides.length < 2}>Move</button>
                        </form>
                        <CopyButton
                          text={buildPassengerMessage({
                            passengerName: item.passenger.name,
                            eventName: event.name,
                            driverName: ride.driver.name,
                            driverPhone: ride.driver.phone ?? undefined,
                            pickupOrder: item.pickupOrder,
                            pickupAddress: item.passenger.originalAddress,
                            departureTime: event.departureTime,
                          })}
                          label="Copy passenger message"
                        />
                        <form action={assignmentEditAction.bind(null, organizerToken, "remove")}><input type="hidden" name="rideId" value={ride.id} /><input type="hidden" name="passengerId" value={item.passengerParticipantId} /><button className="button button-secondary text-sm" disabled={ride.locked}>Remove</button></form>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="no-print mt-5 flex flex-wrap gap-2">
                  <a href={routeLink} target="_blank" rel="noreferrer" className="button button-primary">Open route</a>
                  <CopyButton text={driverMessage} label="Copy driver message" />
                  <ShareButton title={`${event.name} ride for ${ride.driver.name}`} text={driverMessage} url={routeLink} />
                  <form action={assignmentEditAction.bind(null, organizerToken, ride.locked ? "unlock" : "lock")}><input type="hidden" name="rideId" value={ride.id} /><button className="button button-secondary">{ride.locked ? "Unlock ride" : "Lock ride"}</button></form>
                </div>
              </div>
            </details>
          );
        })}
      </section>
      {unassigned.length > 0 && (
        <section className="mt-6">
          <h2 className="text-xl font-black">Unassigned</h2>
          <div className="mt-3 grid gap-3">
            {unassigned.map((person) => {
              const reason = person.status === "INVALID_ADDRESS" ? "Address could not be geocoded" : person.status === "PENDING" ? "Participant not confirmed" : "No available seats or compatible driver";
              return <article className="card p-4" key={person.id}><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-black">{person.name}</h3><p className="text-sm text-[#b42318]">{reason}</p></div>{rides.length > 0 && person.status !== "INVALID_ADDRESS" && person.status !== "PENDING" && <form action={assignmentEditAction.bind(null, organizerToken, "assign")} className="flex gap-2"><input type="hidden" name="passengerId" value={person.id} /><label className="sr-only" htmlFor={`ride-${person.id}`}>Assign driver</label><select id={`ride-${person.id}`} name="rideId" className="min-h-11 rounded-lg border bg-white px-2">{rides.map((ride) => <option value={ride.id} key={ride.id}>{ride.driver.name}</option>)}</select><button className="button button-secondary">Assign</button></form>}</div></article>;
            })}
          </div>
        </section>
      )}
      <form action={generateAssignmentsAction.bind(null, organizerToken)} className="card mt-6 grid gap-4 p-5">
        <h2 className="text-lg font-black">{rides.length ? "Regenerate assignments" : "Generate assignments"}</h2>
        <div className="field"><label htmlFor="maximumDetourKm">Maximum pickup detour (km)</label><input id="maximumDetourKm" name="maximumDetourKm" type="number" inputMode="decimal" min={1} max={100} defaultValue={15} /></div>
        {[["allowEitherDrivers", "Allow “either” participants to become drivers"], ["requireDepartureTimeCompatibility", "Require departure-time compatibility"], ["fillVehicles", "Prefer filling vehicles"], ["preserveLocked", "Preserve locked assignments"]].map(([name, label]) => <label key={name} className="flex min-h-11 items-center gap-3"><input type="checkbox" name={name} defaultChecked className="h-5 w-5" /> <span>{label}</span></label>)}
        <div className="sticky-action"><button className="button button-primary w-full" type="submit">{rides.length ? "Regenerate unlocked assignments" : "Generate assignments"}</button></div>
      </form>
      {rides.length > 0 && <footer className="mt-6 text-center text-sm text-[#60736d]">Approximate total distance: {totalDistance.toFixed(1)} km · Use your browser’s Print command for a printable view.</footer>}
    </main>
  );
}
