import { Suspense } from "react";
import Login from "../pages/Auth/Login";
import { redirect } from "next/navigation";
import { getAuthenticatedUserId } from "../lib/server/authenticated-user.js";
import { LoadingState } from "../lib/loading";

export const instant = false;

export default function LoginRoute() {
  return (
    <Suspense fallback={<LoadingState message="Checking sign-in…" />}>
      <LoginRouteContent />
    </Suspense>
  );
}

async function LoginRouteContent() {
  if (await getAuthenticatedUserId()) redirect("/dashboard");
  return <Login />;
}
