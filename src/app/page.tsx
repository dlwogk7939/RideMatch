import { RideMapWorkspace } from "@/components/ride-map-workspace";
import { SiteHeader } from "@/components/site-header";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const query = await searchParams;

  return (
    <div className="home-screen">
      <SiteHeader />
      <RideMapWorkspace deleted={Boolean(query.deleted)} />
    </div>
  );
}
