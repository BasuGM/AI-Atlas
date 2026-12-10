import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-6 py-20">
      <h1 className="page-title">That page is not in the atlas.</h1>
      <p className="mt-3 text-text-secondary">The lesson, module, or lab in the address does not exist.</p>
      <Link href="/learn" className="mt-6 inline-flex text-sm text-accent-text">
        Back to the modules
      </Link>
    </main>
  );
}
