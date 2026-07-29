import Link from "next/link";
import { createEventAction } from "@/app/actions";
import { ErrorBanner } from "@/components/error-banner";
import { SiteHeader } from "@/components/site-header";

export const metadata = { title: "Set up a ride match" };

export default async function NewEventPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <>
      <SiteHeader compact />
      <main className="shell py-8 md:py-12">
        <div className="mx-auto max-w-2xl">
          <Link href="/" className="mb-4 inline-flex min-h-11 items-center font-bold text-[#087f5b]">← Back</Link>
          <p className="eyebrow mb-3">Ride setup</p>
          <h1 className="text-3xl font-black tracking-tight">Set up your ride match</h1>
          <p className="mt-2 text-[#60736d]">Add where and when everyone is going. We’ll help with the drivers and riders next.</p>
          <div className="mt-5"><ErrorBanner message={error} /></div>
          <form action={createEventAction} className="card mt-6 grid gap-5 p-5 md:p-7">
            <div className="field"><label htmlFor="name">Ride name</label><input id="name" name="name" required autoFocus autoComplete="off" placeholder="Community service day" /></div>
            <div className="field"><label htmlFor="destinationAddress">Destination address</label><input id="destinationAddress" name="destinationAddress" required autoComplete="street-address" /></div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="field"><label htmlFor="eventDate">Event date</label><input id="eventDate" name="eventDate" type="date" required /></div>
              <div className="field"><label htmlFor="departureTime">Departure time</label><input id="departureTime" name="departureTime" type="time" required /></div>
            </div>
            <div className="field"><label htmlFor="returnTime">Return time <span className="hint">(optional)</span></label><input id="returnTime" name="returnTime" type="time" /></div>
            <div className="field"><label htmlFor="description">Description <span className="hint">(optional)</span></label><textarea id="description" name="description" maxLength={500} /></div>
            <button className="button button-primary w-full" type="submit">Continue to riders</button>
            <p className="hint text-center">Temporary events expire seven days after the event date by default.</p>
          </form>
        </div>
      </main>
    </>
  );
}
