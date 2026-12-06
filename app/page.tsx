import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUserId } from "./lib/server/authenticated-user.js";
import { LoadingState } from "./lib/loading";

export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<LoadingState message="Loading…" />}>
      <RootRedirect />
    </Suspense>
  );
}

async function RootRedirect() {
  const destination = await getAuthenticatedUserId() ? "/dashboard" : "/login";
  redirect(destination);
  return null;
}
