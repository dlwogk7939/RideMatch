import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function ExpiredPage() {
  return (
    <>
      <SiteHeader compact />
      <main className="shell grid min-h-[70vh] place-items-center py-12">
        <div className="card max-w-lg p-8 text-center">
          <p className="text-4xl" aria-hidden>⌛</p>
          <h1 className="mt-3 text-2xl font-black">This link is no longer available</h1>
          <p className="mt-3 text-[#60736d]">It may have expired, been revoked, or the event may have been deleted.</p>
          <Link href="/" className="button button-primary mt-6">Return home</Link>
        </div>
      </main>
    </>
  );
}
