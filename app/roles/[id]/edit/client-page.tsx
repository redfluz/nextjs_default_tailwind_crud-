"use client";

import { useEffect, useState } from "react";
import Edit from "../../../pages/Roles/Edit";
import { api } from "../../../lib/api";
import { LoadingState } from "../../../lib/loading";
import type { Role } from "../../../lib/admin-types";

export default function EditRoleRoute({ id }: { id: string }) {
  const [role, setRole] = useState<Role | null>(null);
  useEffect(() => { api<Role[]>("/api/roles").then((roles) => setRole(roles.find((item) => item.id === Number(id)) ?? null)).catch(() => window.location.assign("/login")); }, [id]);
  if (!role) return <LoadingState message="Loading role…" />;
  return <Edit role={role} locked={role.name === "admin"} status={null} error={null}/>;
}
