"use client";

import { useEffect, useState } from "react";
import Edit from "../../../pages/Users/Edit";
import { api } from "../../../lib/api";
import { LoadingState } from "../../../lib/loading";
import type { Role, User } from "../../../lib/admin-types";

export default function EditUserRoute({ id }: { id: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  useEffect(() => { Promise.all([api<User[]>("/api/users"), api<Role[]>("/api/roles")]).then(([users, roleList]) => { setUser(users.find((item) => item.id === Number(id)) ?? null); setRoles(roleList.map((role) => role.name)); }).catch(() => window.location.assign("/login")); }, [id]);
  if (!user) return <LoadingState message="Loading user…" />;
  return <Edit user={{ ...user, created_at: user.created_at ?? "", updated_at: user.created_at ?? "" }} roles={roles} current_role={user.role || null}/>;
}
