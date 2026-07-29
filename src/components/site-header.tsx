import Link from "next/link";
import { CarFront, Plus } from "lucide-react";

export function SiteHeader({ compact = false }: { compact?: boolean }) {
  return (
    <header className="site-header no-print">
      <div className="site-header-inner">
        <Link href="/" className="brand-mark" aria-label="RideMatch home">
          <span className="brand-icon"><CarFront size={19} strokeWidth={2.6} /></span>
          RideMatch
        </Link>
        {!compact && (
          <Link href="/events/new" className="header-action">
            <Plus size={17} strokeWidth={2.5} />
            New match
          </Link>
        )}
      </div>
    </header>
  );
}
