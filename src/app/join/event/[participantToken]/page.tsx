import { TokenType } from "@prisma/client";
import { notFound } from "next/navigation";
import { registerParticipantAction } from "@/app/actions";
import { ErrorBanner } from "@/components/error-banner";
import { SiteHeader } from "@/components/site-header";
import { authorizeToken } from "@/lib/tokens";
import { formatDate } from "@/lib/utils";

export default async function JoinEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ participantToken: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { participantToken } = await params;
  const { error } = await searchParams;
  const event = await authorizeToken(participantToken, TokenType.PARTICIPANT_REGISTRATION);
  if (!event || !event.registrationEnabled) notFound();
  const closed = Boolean(event.registrationDeadline && event.registrationDeadline <= new Date());
  return (
    <>
      <SiteHeader compact />
      <main className="shell py-8 md:py-12">
        <div className="mx-auto max-w-2xl">
          <p className="font-bold uppercase tracking-wider text-[#087f5b]">Ride registration</p>
          <h1 className="mt-2 text-3xl font-black">{event.name}</h1>
          <p className="mt-2 text-[#60736d]">{formatDate(event.eventDate)} · departing {event.departureTime}</p>
          <p className="mt-1 text-[#60736d]">Destination: {event.destinationAddress}</p>
          <div className="mt-5"><ErrorBanner message={error} /></div>
          {closed ? (
            <div className="alert mt-6"><h2 className="font-black">Registration has closed</h2><p className="mt-1">Contact the event organizer if you need to make a change.</p></div>
          ) : (
            <form action={registerParticipantAction.bind(null, participantToken)} className="card mt-6 grid gap-5 p-5 md:p-7">
              <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" required autoFocus autoComplete="name" /></div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="field"><label htmlFor="email">Email <span className="hint">(optional)</span></label><input id="email" name="email" type="email" inputMode="email" autoComplete="email" /></div>
                <div className="field"><label htmlFor="phone">Phone <span className="hint">(optional)</span></label><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" /></div>
              </div>
              <div className="field"><label htmlFor="address">Pickup address</label><input id="address" name="address" required autoComplete="street-address" /></div>
              <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[#aebdb8] bg-white p-3 font-bold">
                <input name="canDrive" type="checkbox" className="h-5 w-5" /> I can volunteer to drive
              </label>
              <div className="field">
                <label htmlFor="vehicleCapacity">Vehicle capacity <span className="hint">(if driving)</span></label>
                <input id="vehicleCapacity" name="vehicleCapacity" type="number" inputMode="numeric" min={2} max={20} />
                <p className="hint">Enter total people the vehicle holds, including you.</p>
              </div>
              <div className="field"><label htmlFor="preferredDepartureTime">Preferred departure <span className="hint">(optional)</span></label><input id="preferredDepartureTime" name="preferredDepartureTime" type="time" /></div>
              <div className="field"><label htmlFor="notes">Notes <span className="hint">(optional)</span></label><textarea id="notes" name="notes" maxLength={500} /></div>
              <button className="button button-primary" type="submit">Submit registration</button>
              <p className="hint text-center">Your details are private and are only visible to the organizer.</p>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
