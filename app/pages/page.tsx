"use client";

import { useEffect, useState } from "react";
import Index from "./Pages/Index";
import { api } from "../lib/api";
import { LoadingState } from "../lib/loading";
import type { Page } from "../lib/admin-types";

export default function PagesRoute() {
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api<Page[]>("/api/pages").then(setPages).catch(() => window.location.assign("/login")).finally(() => setLoading(false)); }, []);
  if (loading) return <LoadingState message="Loading pages…" />;
  return <Index pages={pages} status={null} error={null}/>;
}
