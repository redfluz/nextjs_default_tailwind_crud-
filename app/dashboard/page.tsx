import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Nav } from "../components/nav";
import { getAuthenticatedUserId } from "../lib/server/authenticated-user.js";
import { LoadingState } from "../lib/loading";
import { ArrowUpRight, CodeXml, MessageCircle, CirclePlay, UserRound } from "lucide-react";

export const instant = false;

export default function DashboardPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading dashboard…" />}>
      <AuthenticatedDashboard />
    </Suspense>
  );
}

async function AuthenticatedDashboard() {
  if (!await getAuthenticatedUserId()) redirect("/login");

  return (
    <>
      <Nav />
      <main className="mx-auto min-h-[calc(100dvh-4rem)] max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <section className="relative overflow-hidden rounded-2xl bg-slate-950 px-6 py-8 text-white shadow-sm sm:px-10 sm:py-10">
          <div className="absolute -right-12 -top-24 h-64 w-64 rounded-full bg-red-600/20 blur-3xl" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Redfluz workspace</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Your workspace, at a glance.</h1>
            <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
              Manage people and permissions, and keep up with conversations from one place.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="/messages" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-500">
                <MessageCircle size={16} aria-hidden="true" />
                Open messages
              </a>
              <a href="/profile" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/20 px-4 text-sm font-semibold text-white transition hover:bg-white/10">
                <UserRound size={16} aria-hidden="true" />
                My profile
              </a>
            </div>
          </div>
        </section>

        <section className="mt-8 sm:mt-10" aria-labelledby="redfluz-links-title">
          <div className="mb-4">
            <h2 id="redfluz-links-title" className="text-lg font-semibold text-gray-900">Explore Redfluz</h2>
            <p className="mt-1 text-sm text-gray-500">Follow the project and find more from the team.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <a
              href="https://github.com/redfluz"
              target="_blank"
              rel="noreferrer"
              className="group flex min-h-36 items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md sm:p-6"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-800">
                <CodeXml size={23} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-gray-900">Redfluz on GitHub</span>
                <span className="mt-1 block text-sm leading-5 text-gray-500">Browse code, projects, and updates.</span>
              </span>
              <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-gray-400 transition group-hover:text-gray-900" />
            </a>
            <a
              href="https://www.youtube.com/@redfluz"
              target="_blank"
              rel="noreferrer"
              className="group flex min-h-36 items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md sm:p-6"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <CirclePlay size={23} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-gray-900">Redfluz on YouTube</span>
                <span className="mt-1 block text-sm leading-5 text-gray-500">Watch videos and follow the channel.</span>
              </span>
              <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-gray-400 transition group-hover:text-gray-900" />
            </a>
          </div>
        </section>
      </main>
    </>
  );
}
