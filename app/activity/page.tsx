"use client";

import { useEffect, useState } from "react";
import Index from "../pages/Activity/Index";
import { api } from "../lib/api";
import { LoadingState } from "../lib/loading";

type ActivityItem = { id: number; log_name: string | null; description: string; subject_type: string | null; subject_id: string | null; causer_type: string | null; causer_id: string | null; event: string | null; attribute_changes: Record<string, { old: unknown; new: unknown }> | null; properties: Record<string, unknown> | null; created_at: string };

export default function ActivityRoute() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api<{ activities: (ActivityItem & { actor?: string; subject?: string })[] }>("/api/activity").then((result) => setActivities(result.activities.map((item) => ({
    ...item,
    log_name: null,
    subject_type: item.subject ? "Record" : null,
    subject_id: item.subject ?? null,
    causer_type: null,
    causer_id: item.actor ?? null,
    properties: null,
  })))).catch(() => window.location.assign("/login")).finally(() => setLoading(false)); }, []);
  if (loading) return <LoadingState message="Loading activity…" />;
  return <Index activities={activities} causers={{}}/>;
}
