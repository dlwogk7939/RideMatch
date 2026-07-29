import Link from "next/link";
import { addParticipantAction } from "@/app/actions";
import { ErrorBanner } from "@/components/error-banner";
import { ParticipantFields } from "@/components/participant-fields";

export default async function NewParticipantPage({
  params,
  searchParams,
}: {
  params: Promise<{ organizerToken: string }>;
  searchParams: Promise<{ error?: string; added?: string }>;
}) {
  const { organizerToken } = await params;
  const query = await searchParams;
  return (
    <main className="mx-auto max-w-2xl">
      <Link href={`/manage/event/${organizerToken}/participants`} className="mb-4 inline-flex min-h-11 items-center font-bold text-[#087f5b]">← Participants</Link>
      <h1 className="text-3xl font-black">Add participant</h1>
      <p className="mt-2 text-[#60736d]">Fast entry keeps you here when you choose “Save & add another.”</p>
      <div className="mt-4">
        <ErrorBanner message={query.error} />
        {query.added && <div className="alert success" role="status">Participant saved. Add the next person.</div>}
      </div>
      <form action={addParticipantAction.bind(null, organizerToken)} className="card mt-5 grid gap-5 p-5 md:p-7">
        <ParticipantFields />
        <div className="grid gap-3 sm:grid-cols-2">
          <button className="button button-primary" type="submit" name="intent" value="add-another">Save & add another</button>
          <button className="button button-secondary" type="submit" name="intent" value="done">Save & finish</button>
        </div>
      </form>
    </main>
  );
}
