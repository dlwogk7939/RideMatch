import { notFound } from "next/navigation";
import { TokenType } from "@prisma/client";
import { EventNav } from "@/components/event-nav";
import { SiteHeader } from "@/components/site-header";
import { authorizeToken } from "@/lib/tokens";

export default async function ManageLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ organizerToken: string }>;
}) {
  const { organizerToken } = await params;
  const event = await authorizeToken(organizerToken, TokenType.ORGANIZER);
  if (!event) notFound();
  return (
    <>
      <SiteHeader compact />
      <div className="shell bottom-safe py-5 md:py-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-wider text-[#087f5b]">Managing event</p><p className="font-black">{event.name}</p></div>
          <span className="badge">{event.status.toLowerCase()}</span>
        </div>
        <EventNav token={organizerToken} />
        {children}
      </div>
    </>
  );
}
