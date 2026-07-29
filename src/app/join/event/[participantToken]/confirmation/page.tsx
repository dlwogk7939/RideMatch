import { TokenType } from "@prisma/client";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { authorizeToken } from "@/lib/tokens";

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ participantToken: string }>;
}) {
  const { participantToken } = await params;
  const event = await authorizeToken(participantToken, TokenType.PARTICIPANT_REGISTRATION);
  if (!event) notFound();
  return (
    <>
      <SiteHeader compact />
      <main className="shell grid min-h-[75vh] place-items-center py-12">
        <div className="card max-w-lg p-8 text-center" role="status">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-[#e8f7f1] text-2xl text-[#087f5b] mx-auto" aria-hidden>✓</span>
          <h1 className="mt-5 text-2xl font-black">Registration received</h1>
          <p className="mt-3 text-[#60736d]">Your information for {event.name} was sent privately to the organizer. They’ll contact you with the final ride plan.</p>
        </div>
      </main>
    </>
  );
}
