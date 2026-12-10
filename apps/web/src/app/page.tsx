import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export default async function Home() {
  if (await getCurrentUser()) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <h1 className="text-4xl font-bold">DocChat</h1>
      <p className="mt-3 max-w-md text-gray-600">
        Upload your documents and ask questions in plain language. Every answer
        shows where it came from.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/signup"
          className="rounded-lg bg-black px-5 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="rounded-lg border bg-white px-5 py-2 text-sm font-medium hover:bg-gray-100"
        >
          Log in
        </Link>
      </div>
    </main>
  );
}