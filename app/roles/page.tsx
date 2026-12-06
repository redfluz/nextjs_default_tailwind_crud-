"use client";

import { useEffect, useState } from "react";
import Index from "../pages/Roles/Index";
import { api } from "../lib/api";
import { LoadingState } from "../lib/loading";
import type { Role } from "../lib/admin-types";

export default function RolesRoute() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api<Role[]>("/api/roles").then(setRoles).catch(() => window.location.assign("/login")).finally(() => setLoading(false)); }, []);
  if (loading) return <LoadingState message="Loading roles…" />;
  return <Index roles={roles} status={null} error={null}/>;
}
