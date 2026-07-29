import Link from "next/link";

export default function JoinNotFound() {
  return (
    <main className="shell grid min-h-screen place-items-center py-12">
      <div className="card max-w-md p-8 text-center">
        <h1 className="text-2xl font-black">Registration unavailable</h1>
        <p className="mt-3 text-[#60736d]">This registration link is invalid, disabled, closed, or expired.</p>
        <Link href="/" className="button button-primary mt-6">Return home</Link>
      </div>
    </main>
  );
}
