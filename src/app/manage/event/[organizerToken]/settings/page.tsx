import { TokenType } from "@prisma/client";
import { eventSettingsAction, rotateRegistrationTokenAction } from "@/app/actions";
import { CopyButton } from "@/components/copy-button";
import { authorizeToken } from "@/lib/tokens";
import { formatDate } from "@/lib/utils";

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ organizerToken: string }>;
  searchParams: Promise<{ saved?: string; rotated?: string; participantToken?: string }>;
}) {
  const { organizerToken } = await params;
  const query = await searchParams;
  const event = await authorizeToken(organizerToken, TokenType.ORGANIZER);
  if (!event) return null;
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const registrationUrl = query.participantToken
    ? `${origin}/join/event/${query.participantToken}`
    : undefined;
  return (
    <main className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-black">Settings</h1>
      <p className="mt-1 text-[#60736d]">Registration, retention, and permanent deletion.</p>
      {(query.saved || query.rotated) && <div className="alert success mt-5" role="status">{query.rotated ? "A new registration link was created. The old link is revoked." : "Settings saved."}</div>}
      {registrationUrl && <div className="card mt-5 p-5"><h2 className="font-black">Save the new registration link</h2><p className="hint mt-1">For security, this raw token cannot be recovered later.</p><div className="mt-4"><CopyButton text={registrationUrl} label="Copy registration link" className="button button-primary w-full" /></div></div>}
      <form action={eventSettingsAction.bind(null, organizerToken)} className="card mt-5 grid gap-5 p-5 md:p-7">
        <h2 className="text-lg font-black">Participant registration</h2>
        <label className="flex min-h-12 items-center gap-3 rounded-xl border border-[#d9e3df] p-3 font-bold">
          <input type="checkbox" name="registrationEnabled" defaultChecked={event.registrationEnabled} className="h-5 w-5" /> Registration enabled
        </label>
        <div className="field">
          <label htmlFor="registrationDeadline">Registration deadline <span className="hint">(optional)</span></label>
          <input id="registrationDeadline" name="registrationDeadline" type="datetime-local" defaultValue={event.registrationDeadline ? event.registrationDeadline.toISOString().slice(0, 16) : ""} />
        </div>
        <button className="button button-primary" type="submit" name="intent" value="save">Save settings</button>
      </form>
      <section className="card mt-5 p-5 md:p-7">
        <h2 className="text-lg font-black">Registration link</h2>
        <p className="mt-2 text-sm text-[#60736d]">Creating a new link immediately revokes the previous participant link. It never changes your organizer link.</p>
        <form action={rotateRegistrationTokenAction.bind(null, organizerToken)} className="mt-4">
          <button className="button button-secondary w-full">Create or rotate registration link</button>
        </form>
      </section>
      <section className="card mt-5 p-5 md:p-7">
        <h2 className="text-lg font-black">Temporary data</h2>
        <p className="mt-2 text-sm text-[#60736d]">This event becomes inaccessible on <strong>{formatDate(event.expiresAt)}</strong>, even if database cleanup has not run.</p>
      </section>
      <details className="card mt-5 border-[#f2b8b5] p-5 md:p-7">
        <summary className="font-black text-[#b42318]">Delete event permanently</summary>
        <p className="mt-3 text-sm text-[#60736d]">This permanently removes the event, access links, participant contact details and addresses, and all ride assignments. It cannot be undone.</p>
        <form action={eventSettingsAction.bind(null, organizerToken)} className="mt-4">
          <button className="button button-danger w-full" name="intent" value="delete">Permanently delete event</button>
        </form>
      </details>
    </main>
  );
}
