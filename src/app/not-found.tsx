import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 px-6 py-24 text-center">
      <p className="font-mono text-xs tracking-wide text-accent">404</p>
      <h1 className="text-2xl font-medium text-ink">Nothing running at this path.</h1>
      <p className="text-ink-muted">
        Whatever you were looking for isn&rsquo;t deployed here.
      </p>
      <Link href="/" className="mx-auto mt-2 font-mono text-sm text-accent hover:underline">
        ~/ — back to the system
      </Link>
    </div>
  );
}
