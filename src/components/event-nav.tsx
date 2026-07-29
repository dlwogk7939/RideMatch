import Link from "next/link";

export function EventNav({ token }: { token: string }) {
  const items = [
    ["Event", `/manage/event/${token}`],
    ["Participants", `/manage/event/${token}/participants`],
    ["Assignments", `/manage/event/${token}/assignments`],
    ["Settings", `/manage/event/${token}/settings`],
  ];
  return (
    <nav
      aria-label="Event navigation"
      className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#d9e3df] bg-white pb-[env(safe-area-inset-bottom)] md:static md:mb-6 md:flex md:rounded-xl md:border"
    >
      {items.map(([label, href]) => (
        <Link
          key={label}
          href={href}
          className="flex min-h-14 items-center justify-center px-2 text-center text-xs font-bold text-[#425c54] md:min-h-11 md:px-5 md:text-sm"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
