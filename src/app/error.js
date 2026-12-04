"use client";

export default function Error({ error, reset }) {
  return (
    <main className="flex flex-col items-center justify-center gap-6">
      <h1 className="text-3xl font-semibold">Something went wrong!</h1>

      <p className="text-lg">{error.message}</p>

      <button
        onClick={reset}
        className="rounded-lg bg-teal px-8 py-3 text-lg font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-aqua hover:shadow-lg active:translate-y-0 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal"
      >
        Try again
      </button>
    </main>
  );
}
