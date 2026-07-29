import Link from "next/link";
import { TokenType } from "@prisma/client";
import { notFound } from "next/navigation";
import { updateParticipantAction } from "@/app/actions";
import { ErrorBanner } from "@/components/error-banner";
import { ParticipantFields } from "@/components/participant-fields";
import { db } from "@/lib/db";
import { authorizeToken } from "@/lib/tokens";

export default async function EditParticipantPage({
  params,
  searchParams,
}: {
  params: Promise<{ organizerToken: string; participantId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { organizerToken, participantId } = await params;
  const { error } = await searchParams;
  const event = await authorizeToken(organizerToken, TokenType.ORGANIZER);
  if (!event) return null;
  const participant = await db.participant.findFirst({
    where: { id: participantId, eventId: event.id },
  });
  if (!participant) notFound();
  return (
    <main className="mx-auto max-w-2xl">
      <Link href={`/manage/event/${organizerToken}/participants`} className="mb-4 inline-flex min-h-11 items-center font-bold text-[#087f5b]">← Participants</Link>
      <h1 className="text-3xl font-black">Edit participant</h1>
      <div className="mt-4"><ErrorBanner message={error} /></div>
      <form action={updateParticipantAction.bind(null, organizerToken, participantId)} className="card mt-5 grid gap-5 p-5 md:p-7">
        <ParticipantFields defaults={{
          name: participant.name,
          email: participant.email,
          phone: participant.phone,
          address: participant.originalAddress,
          role: participant.role,
          vehicleCapacity: participant.vehicleCapacity,
          preferredDepartureTime: participant.preferredDepartureTime,
          notes: participant.notes,
        }} />
        <button className="button button-primary" type="submit">Save changes</button>
      </form>
    </main>
  );
}
