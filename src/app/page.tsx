import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const query = await searchParams;
  return (
    <>
      <SiteHeader />
      <main>
        <section className="shell grid gap-8 py-12 md:grid-cols-[1.2fr_.8fr] md:items-center md:py-24">
          <div>
            {query.deleted && <p className="alert success mb-5">The event and its private data were deleted.</p>}
            <p className="mb-3 font-bold uppercase tracking-[.14em] text-[#087f5b]">Temporary event ride planning</p>
            <h1 className="max-w-2xl text-4xl font-black leading-tight tracking-tight md:text-6xl">
              Turn a list of people into a ride plan.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-[#526860]">
              RideAssign matches passengers with volunteer drivers by capacity,
              location, and departure time—without a complicated signup.
            </p>
            <Link href="/events/new" className="button button-primary mt-7 w-full sm:w-auto">
              Create temporary event
            </Link>
          </div>
          <div className="card grid gap-5 p-6">
            {[
              ["1", "Create", "Add the destination and timing."],
              ["2", "Collect", "Enter people or share a private registration link."],
              ["3", "Assign", "Generate, adjust, and share the final rides."],
            ].map(([number, title, text]) => (
              <div key={number} className="grid grid-cols-[2.5rem_1fr] gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#087f5b] font-black text-white">{number}</span>
                <div><h2 className="font-black">{title}</h2><p className="text-sm text-[#60736d]">{text}</p></div>
              </div>
            ))}
          </div>
        </section>
        <section className="border-y border-[#d9e3df] bg-white py-12">
          <div className="shell grid gap-5 md:grid-cols-3">
            <article><h2 className="font-black">Built for groups</h2><p className="mt-2 text-[#60736d]">Clubs, churches, teams, conferences, company events, and volunteer organizations.</p></article>
            <article><h2 className="font-black">Private by design</h2><p className="mt-2 text-[#60736d]">Registration never reveals other participants. Events expire automatically and can be permanently deleted.</p></article>
            <article><h2 className="font-black">Spreadsheets later</h2><p className="mt-2 text-[#60736d]">Google Sheets, Excel, and CSV import are planned, but intentionally excluded from this focused MVP.</p></article>
          </div>
        </section>
      </main>
    </>
  );
}
