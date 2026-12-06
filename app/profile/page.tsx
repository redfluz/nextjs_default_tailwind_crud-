"use client";

import { useEffect, useState } from "react";
import Edit from "../pages/Profile/Edit";
import { api } from "../lib/api";
import { LoadingState } from "../lib/loading";
import type { Me } from "../lib/admin-types";

export default function ProfileRoute() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => { api<Me>("/api/auth/me").then(setMe).catch(() => window.location.assign("/login")); }, []);
  if (!me) return <LoadingState message="Loading profile…" />;
  return <Edit user={me.user}/>;
}
