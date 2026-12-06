"use client";

import { useEffect, useState } from "react";
import Edit from "../../../pages/Pages/Edit";
import { api } from "../../../lib/api";
import { LoadingState } from "../../../lib/loading";
import type { Page } from "../../../lib/admin-types";

export default function EditPageRoute({ id }: { id: string }) {
  const [page, setPage] = useState<Page | null>(null);
  useEffect(() => { api<Page[]>("/api/pages").then((pages) => setPage(pages.find((item) => item.id === Number(id)) ?? null)).catch(() => window.location.assign("/login")); }, [id]);
  if (!page) return <LoadingState message="Loading page…" />;
  return <Edit page={page}/>;
}
