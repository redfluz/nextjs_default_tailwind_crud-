"use client";

import { useEffect, useState } from "react";
import Create from "../../pages/Users/Create";
import { api } from "../../lib/api";
import type { Role } from "../../lib/admin-types";

export default function CreateUserRoute() {
  const [roles, setRoles] = useState<string[]>([]);
  useEffect(() => { api<Role[]>("/api/roles").then((items) => setRoles(items.map((role) => role.name))).catch(() => window.location.assign("/login")); }, []);
  return <Create roles={roles}/>;
}
