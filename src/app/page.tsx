import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-bold text-gray-900">PsyStat</h1>
      <p className="mt-4 text-lg text-gray-600">Statistics Analysis Tool</p>

      <div className="mt-8">
        <Link
          href="/workspace"
          className="inline-flex h-10 items-center justify-center rounded-md bg-indigo-600 px-4 py-2 font-medium text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Get Started
        </Link>
      </div>
    </div>
  );
}
