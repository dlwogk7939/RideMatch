import Link from "next/link";
import { addParticipantsBulkAction } from "@/app/actions";
import { ErrorBanner } from "@/components/error-banner";

export default async function BulkParticipantPage({
  params,
  searchParams,
}: {
  params: Promise<{ organizerToken: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { organizerToken } = await params;
  const { error } = await searchParams;
  return (
    <main>
      <Link href={`/manage/event/${organizerToken}/participants`} className="mb-4 inline-flex min-h-11 items-center font-bold text-[#087f5b]">← Participants</Link>
      <h1 className="text-3xl font-black">Quick add</h1>
      <p className="mt-2 text-[#60736d]">Enter up to three people at once. Leave unused cards blank.</p>
      <div className="mt-4"><ErrorBanner message={error} /></div>
      <form action={addParticipantsBulkAction.bind(null, organizerToken)} className="mt-5 grid gap-4">
        {[0, 1, 2].map((index) => (
          <fieldset key={index} className="card grid gap-4 p-5">
            <legend className="px-2 font-black">Person {index + 1}</legend>
            <div className="field"><label htmlFor={`name-${index}`}>Name</label><input id={`name-${index}`} name={`name-${index}`} autoFocus={index === 0} autoComplete="off" /></div>
            <div className="field"><label htmlFor={`address-${index}`}>Pickup address</label><input id={`address-${index}`} name={`address-${index}`} autoComplete="street-address" /></div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="field"><label htmlFor={`phone-${index}`}>Phone</label><input id={`phone-${index}`} name={`phone-${index}`} type="tel" inputMode="tel" /></div>
              <div className="field"><label htmlFor={`role-${index}`}>Role</label><select id={`role-${index}`} name={`role-${index}`} defaultValue="passenger"><option value="passenger">Passenger</option><option value="driver">Driver</option><option value="either">Either</option></select></div>
              <div className="field"><label htmlFor={`vehicleCapacity-${index}`}>Capacity</label><input id={`vehicleCapacity-${index}`} name={`vehicleCapacity-${index}`} type="number" inputMode="numeric" min={2} max={20} /></div>
            </div>
          </fieldset>
        ))}
        <button className="button button-primary" type="submit">Save entered participants</button>
      </form>
    </main>
  );
}
