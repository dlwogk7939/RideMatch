import Link from "next/link";

export function SiteHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className="no-print border-b border-[#d9e3df] bg-white/85 backdrop-blur">
      <div className="shell flex min-h-16 items-center justify-between gap-4">
        <Link href="/" className="text-xl font-black tracking-tight text-[#087f5b]">
          RideAssign
        </Link>
        {!compact && (
          <Link href="/events/new" className="button button-primary text-sm">
            Create event
          </Link>
        )}
      </div>
    </header>
  );
}
